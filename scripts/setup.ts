import { copyFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { eq, sql } from 'drizzle-orm';
import type { Role } from '@upview/shared';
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

/** Creates the demo users and sample campaigns. Passwords are returned, never stored in plain text. */
export async function runSetup(opts: {
  dbUrl: string;
  reset?: boolean;
  now?: Date;
}): Promise<{ accounts: Account[] }> {
  const { db, close } = openDb(opts.dbUrl);
  try {
    const now = opts.now ?? new Date();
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
      const temporaryPassword = generateTempPassword();
      const email = `${p.name.toLowerCase()}@upview.local`;
      const row = db
        .insert(users)
        .values({
          email,
          name: p.name,
          role: p.role,
          passwordHash: await hashPassword(temporaryPassword),
          mustChangePassword: true,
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

    // Replay the history through the real service so every audit row and version is genuine.
    let at = now;
    const clock = () => at;
    for (const s of SEED_ITEMS) {
      at = new Date(now.getTime() - s.createdHoursAgo * HOUR);
      const item = createItem(db, clock, who(s.author), {
        title: s.title,
        description: s.description,
        assetUrls: [s.assetUrl],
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
  if (!existsSync('.env') && existsSync('.env.example')) copyFileSync('.env.example', '.env');
  if (existsSync('.env')) process.loadEnvFile('.env');
  const dbUrl = process.env.DATABASE_URL ?? './data/app.db';
  try {
    const { accounts } = await runSetup({ dbUrl, reset });
    console.log(
      '\nDemo accounts. These temporary passwords are shown ONCE; each user must change theirs on first sign-in.\n',
    );
    console.table(
      accounts.map((a) => ({
        role: a.role,
        name: a.name,
        email: a.email,
        'temporary password': a.temporaryPassword,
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
