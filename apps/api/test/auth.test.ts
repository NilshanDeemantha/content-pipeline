import request from 'supertest';
import { eq } from 'drizzle-orm';
import { afterEach, describe, expect, it } from 'vitest';
import { sessions, users } from '../src/db/schema';
import { makeTestApp, type TestApp } from './helpers';

const H = 3_600_000;
let t: TestApp;
afterEach(() => t?.close());

const post = (path: string, body: unknown = {}) =>
  request(t.app)
    .post(`/api/v1${path}`)
    .set('Origin', t.config.WEB_ORIGIN)
    .send(body as object);
const cookieOf = (res: request.Response) => (res.headers['set-cookie'] as unknown as string[])[0]!;
const sidOf = (res: request.Response) => cookieOf(res).split(';')[0]!.split('=')[1]!;

describe('login', () => {
  it('sets an httpOnly SameSite=Lax cookie and stores only a hash of the token', async () => {
    t = makeTestApp();
    const u = await t.factory.user({ role: 'lead' });
    const res = await post('/auth/login', { email: u.email, password: u.password });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ email: u.email, role: 'lead', mustChangePassword: false });
    expect(res.body.passwordHash).toBeUndefined();
    const c = cookieOf(res);
    expect(c).toMatch(/^sid=/);
    expect(c).toMatch(/HttpOnly/i);
    expect(c).toMatch(/SameSite=Lax/i);
    expect(c).not.toMatch(/Secure/i);
    const rows = t.db.select().from(sessions).all();
    expect(rows).toHaveLength(1);
    expect(rows[0]!.tokenHash).not.toBe(sidOf(res));
  });

  it('gives the same 401 for wrong password, unknown email and deactivated user', async () => {
    t = makeTestApp();
    const u = await t.factory.user({ role: 'creator' });
    const off = await t.factory.user({ role: 'creator', active: false });
    const bodies = [
      await post('/auth/login', { email: u.email, password: 'wrong-password' }),
      await post('/auth/login', { email: 'nobody@upview.test', password: 'wrong-password' }),
      await post('/auth/login', { email: off.email, password: off.password }),
    ];
    for (const r of bodies) expect(r.status).toBe(401);
    for (const r of bodies) expect(r.body).toEqual(bodies[0]!.body);
    expect(bodies[0]!.body.code).toBe('INVALID_CREDENTIALS');
  });

  it('treats the email case-insensitively', async () => {
    t = makeTestApp();
    const u = await t.factory.user({ role: 'lead', email: 'lead@upview.local' });
    const res = await post('/auth/login', { email: 'Lead@Upview.Local', password: u.password });
    expect(res.status).toBe(200);
  });

  it('rate-limits the 6th failed attempt with Retry-After', async () => {
    t = makeTestApp();
    const u = await t.factory.user({ role: 'creator' });
    for (let i = 0; i < 5; i++) {
      expect(
        (await post('/auth/login', { email: u.email, password: 'bad-password-1' })).status,
      ).toBe(401);
    }
    const res = await post('/auth/login', { email: u.email, password: 'bad-password-1' });
    expect(res.status).toBe(429);
    expect(res.body.code).toBe('RATE_LIMITED');
    expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('limits per real client behind the Next proxy: an attacker cannot lock out someone else', async () => {
    t = makeTestApp();
    const u = await t.factory.user({ role: 'creator' });
    const from = (ip: string, password: string) =>
      request(t.app)
        .post('/api/v1/auth/login')
        .set('Origin', t.config.WEB_ORIGIN)
        .set('X-Forwarded-For', ip)
        .send({ email: u.email, password });
    for (let i = 0; i < 5; i++)
      expect((await from('203.0.113.9', 'bad-password-1')).status).toBe(401);
    expect((await from('203.0.113.9', 'bad-password-1')).status).toBe(429);
    // The real user, on another IP, still signs in.
    expect((await from('198.51.100.7', u.password)).status).toBe(200);
  });

  it('caps failed logins per IP across many emails (password spraying)', async () => {
    t = makeTestApp();
    const spray = (i: number) =>
      request(t.app)
        .post('/api/v1/auth/login')
        .set('Origin', t.config.WEB_ORIGIN)
        .set('X-Forwarded-For', '203.0.113.50')
        .send({ email: `nobody${i}@upview.local`, password: 'bad-password-1' });
    for (let i = 0; i < 30; i++) expect((await spray(i)).status).toBe(401);
    expect((await spray(30)).status).toBe(429);
  });

  it('rate-limits wrong current passwords on change-password', async () => {
    t = makeTestApp();
    const u = await t.factory.user({ role: 'creator' });
    const agent = await t.agentFor(u);
    const change = () =>
      agent.post('/api/v1/auth/change-password').send({
        currentPassword: 'wrong-current-1',
        newPassword: 'New-password-123',
        confirmPassword: 'New-password-123',
      });
    for (let i = 0; i < 5; i++) expect((await change()).status).toBe(401);
    expect((await change()).status).toBe(429);
  });

  it('does not count successful logins against the limit', async () => {
    t = makeTestApp();
    const u = await t.factory.user({ role: 'creator' });
    for (let i = 0; i < 7; i++) {
      expect((await post('/auth/login', { email: u.email, password: u.password })).status).toBe(
        200,
      );
    }
  });
});

describe('sessions', () => {
  it('lasts 12 hours, or 7 days with remember', async () => {
    t = makeTestApp();
    const u = await t.factory.user({ role: 'creator' });
    await post('/auth/login', { email: u.email, password: u.password });
    await post('/auth/login', { email: u.email, password: u.password, remember: true });
    const [short, long] = t.db.select().from(sessions).all();
    const now = t.clock.now.getTime();
    expect(short!.expiresAt.getTime()).toBe(now + 12 * H);
    expect(long!.expiresAt.getTime()).toBe(now + 7 * 24 * H);
  });

  it('expires: /auth/me is 401 after 12h + 1s', async () => {
    t = makeTestApp();
    const u = await t.factory.user({ role: 'creator' });
    const agent = await t.agentFor(u);
    expect((await agent.get('/api/v1/auth/me')).status).toBe(200);
    t.clock.advance(12 * H + 1000);
    expect((await agent.get('/api/v1/auth/me')).status).toBe(401);
  });

  it('logout returns 204 and the cookie stops working', async () => {
    t = makeTestApp();
    const u = await t.factory.user({ role: 'creator' });
    const agent = await t.agentFor(u);
    expect((await agent.post('/api/v1/auth/logout').send({})).status).toBe(204);
    expect((await agent.get('/api/v1/auth/me')).status).toBe(401);
  });

  it('a deactivated user with a live session gets 401', async () => {
    t = makeTestApp();
    const u = await t.factory.user({ role: 'creator' });
    const agent = await t.agentFor(u);
    t.db.update(users).set({ deactivatedAt: t.clock.now }).where(eq(users.id, u.id)).run();
    expect((await agent.get('/api/v1/auth/me')).status).toBe(401);
  });
});

describe('csrf', () => {
  it('rejects a POST without Origin, with another Origin, or with a non-JSON content type', async () => {
    t = makeTestApp();
    const u = await t.factory.user({ role: 'creator' });
    const creds = { email: u.email, password: u.password };
    const noOrigin = await request(t.app).post('/api/v1/auth/login').send(creds);
    const other = await request(t.app)
      .post('/api/v1/auth/login')
      .set('Origin', 'http://evil.test')
      .send(creds);
    const text = await request(t.app)
      .post('/api/v1/auth/login')
      .set('Origin', t.config.WEB_ORIGIN)
      .set('content-type', 'text/plain')
      .send(JSON.stringify(creds));
    for (const r of [noOrigin, other, text]) {
      expect(r.status).toBe(403);
      expect(r.body.code).toBe('CSRF_FAILED');
    }
  });
});

describe('forced password change', () => {
  it('blocks everything except /auth/me, change-password and logout', async () => {
    t = makeTestApp();
    const u = await t.factory.user({ role: 'creator', mustChangePassword: true });
    const agent = await t.agentFor(u);
    const blocked = await agent.get('/api/v1/items?scope=active');
    expect(blocked.status).toBe(403);
    expect(blocked.body.code).toBe('PASSWORD_CHANGE_REQUIRED');
    const me = await agent.get('/api/v1/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.mustChangePassword).toBe(true);
  });

  it('rejects a wrong current password with 401 INVALID_CREDENTIALS', async () => {
    t = makeTestApp();
    const u = await t.factory.user({ role: 'creator', mustChangePassword: true });
    const agent = await t.agentFor(u);
    const res = await agent.post('/api/v1/auth/change-password').send({
      currentPassword: 'wrong-password',
      newPassword: 'brand-new-pass-1',
      confirmPassword: 'brand-new-pass-1',
    });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('INVALID_CREDENTIALS');
  });

  it('clears the flag, issues a new session and kills every old one', async () => {
    t = makeTestApp();
    const u = await t.factory.user({ role: 'creator', mustChangePassword: true });
    const other = await post('/auth/login', { email: u.email, password: u.password }); // a second tab
    const agent = await t.agentFor(u);
    const res = await agent.post('/api/v1/auth/change-password').send({
      currentPassword: u.password,
      newPassword: 'brand-new-pass-1',
      confirmPassword: 'brand-new-pass-1',
    });
    expect(res.status).toBe(200);
    expect(res.body.mustChangePassword).toBe(false);
    expect((await agent.get('/api/v1/auth/me')).status).toBe(200); // new cookie works
    const oldTab = await request(t.app)
      .get('/api/v1/auth/me')
      .set('Cookie', cookieOf(other).split(';')[0]!);
    expect(oldTab.status).toBe(401);
    expect(t.db.select().from(sessions).all()).toHaveLength(1);
    expect(
      (await post('/auth/login', { email: u.email, password: 'brand-new-pass-1' })).status,
    ).toBe(200);
  });
});

describe('secrets', () => {
  it('never returns password_hash and stores no raw password', async () => {
    t = makeTestApp();
    const u = await t.factory.user({ role: 'lead' });
    const res = await post('/auth/login', { email: u.email, password: u.password });
    expect(JSON.stringify(res.body)).not.toMatch(/argon2|passwordHash|password_hash/);
    const row = t.db.select().from(users).where(eq(users.id, u.id)).get()!;
    expect(row.passwordHash).toMatch(/^\$argon2id\$/);
    expect(row.passwordHash).not.toContain(u.password);
  });
});
