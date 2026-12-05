import { afterEach, describe, expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { sessions } from '../src/db/schema';
import { makeTestApp, type TestApp } from './helpers';

let t: TestApp;
afterEach(() => t?.close());

describe('database', () => {
  it('migrations create all five tables', () => {
    t = makeTestApp();
    const rows = t.db.all<{ name: string }>(
      sql`select name from sqlite_master where type = 'table'`,
    );
    const names = rows.map((r) => r.name);
    for (const n of ['users', 'sessions', 'content_items', 'reviews', 'audit_entries']) {
      expect(names).toContain(n);
    }
  });
  it('enforces foreign keys', () => {
    t = makeTestApp();
    expect(() =>
      t.db
        .insert(sessions)
        .values({ tokenHash: 'h', userId: 999, expiresAt: new Date(), createdAt: new Date() })
        .run(),
    ).toThrow(/FOREIGN KEY/i);
  });
  it('numbers the first item 101', async () => {
    t = makeTestApp();
    const author = await t.factory.user({ role: 'creator' });
    expect(t.factory.item({ author }).id).toBe(101);
  });
});
