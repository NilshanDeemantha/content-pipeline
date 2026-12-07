import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { eq, sql } from 'drizzle-orm';
import { UPLOADS_PATH, type Role } from '@upview/shared';
import { generateTempPassword, hashPassword } from '../apps/api/src/auth/password';
import { openDb } from '../apps/api/src/db/client';
import { auditEntries, contentItems, reviews, sessions, users } from '../apps/api/src/db/schema';
import { findItem } from '../apps/api/src/repositories/items';
import {
  applyAction,
  createItem,
  editItem,
  type CurrentUser,
} from '../apps/api/src/services/items';
import { SEED_ITEMS } from './seed-items';

export class AlreadySetUpError extends Error {
  constructor() {
    super('Already set up, use --reset');
  }
}

export type Account = { role: Role; name: string; email: string; temporaryPassword: string };

const PEOPLE: { name: string; role: Role }[] = [
  { name: 'Marcus', role: 'lead' },
  { name: 'Samira', role: 'creator' },
  { name: 'Daniel', role: 'creator' },
  { name: 'Alex', role: 'reviewer' },
  { name: 'Priya', role: 'reviewer' },
];
const HOUR = 3_600_000;
const SAMPLE_ASSETS = fileURLToPath(new URL('./sample-assets', import.meta.url));

/**
 * Copies a sample creative into the uploads folder and returns its asset path. The name is a UUID
 * derived from the file name, so running setup again reuses the same files instead of piling up copies.
 */
function sampleAsset(uploadDir: string, file: string): string {
  const h = createHash('sha256').update(file).digest('hex');
  const name = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}${extname(file)}`;
  const target = join(uploadDir, name);
  if (!existsSync(target)) copyFileSync(join(SAMPLE_ASSETS, file), target);
  return `${UPLOADS_PATH}${name}`;
}

/** Creates the demo users and sample campaigns. Passwords are returned, never stored in plain text. */
export async function runSetup(opts: {
  dbUrl: string;
  /** Where the sample creatives are copied (the API's UPLOAD_DIR). */
  uploadDir?: string;
  reset?: boolean;
  /** Demo mode: every account gets this one password and no forced change at first sign-in. */
  demoPassword?: string;
  now?: Date;
}): Promise<{ accounts: Account[] }> {
  const { db, close } = openDb(opts.dbUrl);
  try {
    const now = opts.now ?? new Date();
    const uploadDir = opts.uploadDir ?? './data/uploads';
    if (db.select().from(users).where(eq(users.role, 'lead')).get()) {
      if (!opts.reset) throw new AlreadySetUpError();
      db.transaction((tx) => {
        for (const t of [auditEntries, reviews, sessions, contentItems, users]) tx.delete(t).run();
        tx.run(sql`update sqlite_sequence set seq = 100 where name = 'content_items'`);
        tx.run(
          sql`delete from sqlite_sequence where name in ('users', 'sessions', 'reviews', 'audit_entries')`,
        );
      });
    }

    const accounts: Account[] = [];
    const actors = new Map<string, CurrentUser>();
    for (const p of PEOPLE) {
      const temporaryPassword = opts.demoPassword ?? generateTempPassword();
      const email = `${p.name.toLowerCase()}@upview.local`;
      const row = db
        .insert(users)
        .values({
          email,
          name: p.name,
          role: p.role,
          passwordHash: await hashPassword(temporaryPassword),
          mustChangePassword: !opts.demoPassword,
          createdAt: now,
        })
        .returning()
        .get();
      accounts.push({ role: p.role, name: p.name, email, temporaryPassword });
      actors.set(p.name, {
        id: row.id,
        role: p.role,
        name: p.name,
        email,
        mustChangePassword: false,
      });
    }
    const who = (name: string) => actors.get(name)!;

    mkdirSync(uploadDir, { recursive: true });
    // Replay the history through the real service so every audit row and version is genuine.
    let at = now;
    const clock = () => at;
    for (const s of SEED_ITEMS) {
      at = new Date(now.getTime() - s.createdHoursAgo * HOUR);
      const item = createItem(db, clock, who(s.author), {
        title: s.title,
        description: s.description,
        assetUrls: s.assets.map((f) => sampleAsset(uploadDir, f)),
      });
      for (const step of s.steps) {
        at = new Date(now.getTime() - step.hoursAgo * HOUR);
        const expectedVersion = findItem(db, item.id)!.version;
        const actor = who(step.by);
        switch (step.do) {
          case 'edit':
            editItem(db, clock, actor, item.id, { expectedVersion, ...step.fields });
            break;
          case 'submit':
            applyAction(db, clock, actor, item.id, {
              action: 'submit',
              expectedVersion,
              reviewerId: who(step.reviewer).id,
            });
            break;
          case 'approve':
            applyAction(db, clock, actor, item.id, {
              action: 'approve',
              expectedVersion,
              comment: step.comment || undefined,
            });
            break;
          case 'request_changes':
            applyAction(db, clock, actor, item.id, {
              action: 'request_changes',
              expectedVersion,
              comment: step.comment,
            });
            break;
          default:
            applyAction(db, clock, actor, item.id, { action: step.do, expectedVersion });
        }
      }
    }
    return { accounts };
  } finally {
    close();
  }
}

async function main() {
  const reset = process.argv.includes('--reset');
  // One generated password for all five accounts, so reviewers can switch roles quickly.
  const demoPassword = process.argv.includes('--demo') ? generateTempPassword() : undefined;
  if (!existsSync('.env') && existsSync('.env.example')) copyFileSync('.env.example', '.env');
  if (existsSync('.env')) process.loadEnvFile('.env');
  const dbUrl = process.env.DATABASE_URL ?? './data/app.db';
  try {
    const uploadDir = process.env.UPLOAD_DIR ?? './data/uploads';
    const { accounts } = await runSetup({ dbUrl, uploadDir, reset, demoPassword });
    console.log(
      demoPassword
        ? '\nDemo accounts. One shared password, shown ONCE, no change needed at sign-in (demo mode).\n'
        : '\nDemo accounts. These temporary passwords are shown ONCE; each user must change theirs on first sign-in.\n',
    );
    console.table(
      accounts.map((a) => ({
        role: a.role,
        name: a.name,
        email: a.email,
        [demoPassword ? 'password' : 'temporary password']: a.temporaryPassword,
      })),
    );
    console.log('Next: npm run dev  →  http://localhost:3000\n');
  } catch (e) {
    if (e instanceof AlreadySetUpError) {
      console.error(
        'Already set up, use `npm run setup -- --reset` to start over (this wipes the database).',
      );
      process.exit(1);
    }
    throw e;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) void main();
