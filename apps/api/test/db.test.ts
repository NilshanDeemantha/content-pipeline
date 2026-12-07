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

  describe('guards under the state machine', () => {
    // The SQLite message (from RAISE) is on the error's cause; drizzle wraps it.
    const raw = (q: string) => () => {
      try {
        t.db.run(sql.raw(q));
      } catch (e) {
        throw (e as { cause?: Error }).cause ?? e;
      }
    };
    it('rejects a status jump that skips review', async () => {
      t = makeTestApp();
      const author = await t.factory.user({ role: 'creator' });
      const { id } = t.factory.item({ author });
      expect(
        raw(`update content_items set status = 'published', version = 2 where id = ${id}`),
      ).toThrow(/state machine/);
      expect(
        raw(`update content_items set status = 'bogus', version = 2 where id = ${id}`),
      ).toThrow();
    });
    it('rejects a write that does not move the version by one', async () => {
      t = makeTestApp();
      const author = await t.factory.user({ role: 'creator' });
      const { id } = t.factory.item({ author });
      expect(raw(`update content_items set title = 'x' where id = ${id}`)).toThrow(/version/);
      expect(
        raw(`update content_items set title = 'x', version = 2 where id = ${id}`),
      ).not.toThrow();
    });
    it('locks content outside draft and changes requested, and keeps final states final', async () => {
      t = makeTestApp();
      const author = await t.factory.user({ role: 'creator' });
      const a = t.factory.item({ author, status: 'approved' });
      expect(raw(`update content_items set title = 'x', version = 2 where id = ${a.id}`)).toThrow(
        /content/,
      );
      const p = t.factory.item({ author, status: 'published' });
      expect(
        raw(`update content_items set status = 'draft', version = 2 where id = ${p.id}`),
      ).toThrow(/final/);
    });
    it('keeps the audit trail append-only', async () => {
      t = makeTestApp();
      const author = await t.factory.user({ role: 'creator' });
      // Also: the brief's single assetUrl field is accepted over HTTP.
      const res = await (
        await t.agentFor(author)
      )
        .post('/api/v1/items')
        .send({ title: 'Guarded', assetUrl: 'https://cdn.x/a.png' });
      expect(res.status).toBe(201);
      expect(res.body.assetUrls).toEqual(['https://cdn.x/a.png']);
      expect(raw(`update audit_entries set comment = 'rewritten'`)).toThrow(/append-only/);
    });
  });
});
