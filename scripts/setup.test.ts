import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDb } from '../apps/api/src/db/client';
import { auditEntries, contentItems, users } from '../apps/api/src/db/schema';
import { UPLOADED_ASSET } from '@upview/shared';
import { AlreadySetUpError, runSetup, withDemoAccounts, type Account } from './setup';

const NOW = new Date('2026-12-05T10:00:00Z');
let dir: string;
let dbUrl: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'upview-setup-'));
  dbUrl = join(dir, 'app.db');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const read = <T>(fn: (db: ReturnType<typeof openDb>['db']) => T): T => {
  const { db, close } = openDb(dbUrl);
  try {
    return fn(db);
  } finally {
    close();
  }
};

describe('runSetup', () => {
  it('creates five users, one Lead, all forced to change their password', async () => {
    const { accounts } = await runSetup({ dbUrl, uploadDir: join(dir, 'uploads'), now: NOW });
    expect(accounts.map((a) => a.role).sort()).toEqual([
      'creator',
      'creator',
      'lead',
      'reviewer',
      'reviewer',
    ]);
    for (const a of accounts) expect(a.temporaryPassword).toHaveLength(16);
    const rows = read((db) => db.select().from(users).all());
    expect(rows).toHaveLength(5);
    expect(rows.every((u) => u.mustChangePassword)).toBe(true);
    expect(rows.filter((u) => u.role === 'lead')).toHaveLength(1);
    expect(rows.find((u) => u.role === 'lead')?.email).toBe('marcus@upview.local');
  });

  it('demo mode gives every account the same password with no forced change', async () => {
    const demoPassword = 'Demo-only-pass-1';
    const { accounts } = await runSetup({
      dbUrl,
      uploadDir: join(dir, 'uploads'),
      now: NOW,
      demoPassword,
    });
    expect(accounts.every((a) => a.temporaryPassword === demoPassword)).toBe(true);
    const rows = read((db) => db.select().from(users).all());
    expect(rows.some((u) => u.mustChangePassword)).toBe(false);
  });

  it('gives every sample campaign 1–3 real files in the uploads folder, reused on reset', async () => {
    const uploads = join(dir, 'uploads');
    await runSetup({ dbUrl, uploadDir: uploads, now: NOW });
    const items = read((db) => db.select().from(contentItems).all());
    for (const i of items) {
      expect(i.assetUrls.length).toBeGreaterThanOrEqual(1);
      expect(i.assetUrls.length).toBeLessThanOrEqual(3);
      for (const url of i.assetUrls) {
        expect(url).toMatch(UPLOADED_ASSET);
        expect(existsSync(join(uploads, url.split('/').pop()!))).toBe(true);
      }
    }
    const count = readdirSync(uploads).length;
    await runSetup({ dbUrl, uploadDir: uploads, now: NOW, reset: true });
    expect(readdirSync(uploads)).toHaveLength(count);
  });

  it('refuses a second run without reset', async () => {
    await runSetup({ dbUrl, uploadDir: join(dir, 'uploads'), now: NOW });
    await expect(
      runSetup({ dbUrl, uploadDir: join(dir, 'uploads'), now: NOW }),
    ).rejects.toBeInstanceOf(AlreadySetUpError);
  });

  it('reset starts over with new passwords and the same data shape', async () => {
    const first = await runSetup({ dbUrl, uploadDir: join(dir, 'uploads'), now: NOW });
    const second = await runSetup({
      dbUrl,
      uploadDir: join(dir, 'uploads'),
      now: NOW,
      reset: true,
    });
    expect(second.accounts[0]!.temporaryPassword).not.toBe(first.accounts[0]!.temporaryPassword);
    expect(read((db) => db.select().from(users).all())).toHaveLength(5);
    const ids = read((db) =>
      db
        .select()
        .from(contentItems)
        .all()
        .map((i) => i.id),
    );
    expect(ids).toEqual(Array.from({ length: 18 }, (_, i) => 101 + i));
  });

  it('replays the sample campaigns into the statuses shown in the design', async () => {
    await runSetup({ dbUrl, uploadDir: join(dir, 'uploads'), now: NOW });
    const status = (id: number) =>
      read((db) => db.select().from(contentItems).where(eq(contentItems.id, id)).get()?.status);
    expect(status(101)).toBe('draft');
    expect(status(103)).toBe('in_review');
    expect(status(106)).toBe('partially_approved');
    expect(status(107)).toBe('approved');
    expect(status(108)).toBe('published');
    expect(status(113)).toBe('changes_requested');
    expect(status(118)).toBe('published');
  });

  it('gives every item at least one audit entry, all in the past', async () => {
    await runSetup({ dbUrl, uploadDir: join(dir, 'uploads'), now: NOW });
    const entries = read((db) => db.select().from(auditEntries).all());
    for (let id = 101; id <= 118; id++) expect(entries.some((e) => e.itemId === id)).toBe(true);
    expect(entries.every((e) => e.createdAt.getTime() <= NOW.getTime())).toBe(true);
  });
});

describe('withDemoAccounts (.env block)', () => {
  const acc = (pw: string): Account[] => [
    { role: 'lead', name: 'Marcus', email: 'marcus@upview.local', temporaryPassword: pw },
  ];
  it('appends the sign-ins as comments and keeps the settings', () => {
    const out = withDemoAccounts('PORT=4000\n', acc('pw-1'), false);
    expect(out.startsWith('PORT=4000\n')).toBe(true);
    expect(out).toContain('marcus@upview.local');
    expect(out).toContain('pw-1');
    // Comments only, so nothing new is loaded as configuration.
    expect(out.split('\n').filter((l) => l && !l.startsWith('#'))).toEqual(['PORT=4000']);
  });
  it('replaces the block on a rerun instead of adding a second one', () => {
    const once = withDemoAccounts('PORT=4000\n', acc('old-pw'), false);
    const twice = withDemoAccounts(once, acc('new-pw'), true);
    expect(twice).not.toContain('old-pw');
    expect(twice).toContain('new-pw');
    expect(twice.match(/>>> Demo accounts/g)).toHaveLength(1);
  });
});
