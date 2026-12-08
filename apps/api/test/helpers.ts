import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { Role, Status, Verdict } from '@upview/shared';
import { createApp } from '../src/app';
import { hashPassword } from '../src/auth/password';
import { loadConfig } from '../src/config';
import { openDb } from '../src/db/client';
import { contentItems, reviews, users } from '../src/db/schema';
import { createEvents } from '../src/services/events';

export const DEFAULT_PASSWORD = 'Passw0rd!long';
export type TestUser = { id: number; role: Role; name: string; email: string; password: string };

const hashes = new Map<string, Promise<string>>();
const hashOnce = (pw: string) => {
  if (!hashes.has(pw)) hashes.set(pw, hashPassword(pw));
  return hashes.get(pw)!;
};

/** A real Express app on a fresh temporary SQLite database, with a controllable clock. */
export function makeTestApp(opts: { now?: Date } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'upview-test-'));
  const { db, close: closeDb } = openDb(join(dir, 'test.db'));
  const clock = {
    now: opts.now ?? new Date('2026-06-01T09:00:00.000Z'),
    advance(ms: number) {
      this.now = new Date(this.now.getTime() + ms);
    },
  };
  const config = loadConfig({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    UPLOAD_DIR: join(dir, 'uploads'),
  });
  const events = createEvents();
  const app = createApp({ db, clock: () => clock.now, config, events });
  let n = 0;

  const factory = {
    async user(o: {
      role: Role;
      name?: string;
      email?: string;
      password?: string;
      mustChangePassword?: boolean;
      active?: boolean;
    }): Promise<TestUser> {
      n += 1;
      const password = o.password ?? DEFAULT_PASSWORD;
      const name = o.name ?? `${o.role} ${n}`;
      const email = (o.email ?? `${o.role}${n}@upview.test`).toLowerCase();
      const row = db
        .insert(users)
        .values({
          email,
          name,
          role: o.role,
          passwordHash: await hashOnce(password),
          mustChangePassword: o.mustChangePassword ?? false,
          deactivatedAt: o.active === false ? clock.now : null,
          createdAt: clock.now,
        })
        .returning({ id: users.id })
        .get();
      return { id: row.id, role: o.role, name, email, password };
    },
    item(o: {
      author: { id: number };
      status?: Status;
      reviewer?: { id: number } | null;
      version?: number;
      title?: string;
      updatedAt?: Date;
    }) {
      n += 1;
      return db
        .insert(contentItems)
        .values({
          title: o.title ?? `Campaign ${n}`,
          description: '',
          assetUrls: ['https://cdn.example.com/a.png'],
          status: o.status ?? 'draft',
          version: o.version ?? 1,
          authorId: o.author.id,
          reviewerId: o.reviewer?.id ?? null,
          createdAt: clock.now,
          updatedAt: o.updatedAt ?? clock.now,
        })
        .returning()
        .get();
    },
    review(o: {
      item: { id: number; version: number };
      reviewer: { id: number };
      verdict: Verdict;
    }) {
      return db
        .insert(reviews)
        .values({
          itemId: o.item.id,
          reviewerId: o.reviewer.id,
          verdict: o.verdict,
          comment: o.verdict === 'request_changes' ? 'Please fix' : null,
          itemVersion: o.item.version,
          createdAt: clock.now,
        })
        .returning()
        .get();
    },
  };

  /** A Supertest agent that is already signed in and sends the allowed Origin. */
  async function agentFor(user: { email: string; password: string }) {
    const agent = request.agent(app).set('Origin', config.WEB_ORIGIN);
    const res = await agent
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: user.password });
    if (res.status !== 200) throw new Error(`agentFor: login failed with ${res.status}`);
    return agent;
  }

  return {
    app,
    agentFor,
    db,
    clock,
    config,
    events,
    factory,
    close() {
      closeDb();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
export type TestApp = ReturnType<typeof makeTestApp>;
