import http from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { makeTestApp, type TestApp, type TestUser } from './helpers';

let t: TestApp;
let server: http.Server | undefined;
const open: http.IncomingMessage[] = [];
afterEach(async () => {
  open.forEach((r) => r.destroy());
  open.length = 0;
  await new Promise((r) => (server ? server.close(r) : r(null)));
  server = undefined;
  t?.close();
});

/** Opens GET /events as the user and collects the text it receives. */
async function stream(user: TestUser) {
  if (!server) {
    server = t.app.listen(0);
    await new Promise((r) => server!.once('listening', r));
  }
  const login = await request(t.app)
    .post('/api/v1/auth/login')
    .set('Origin', t.config.WEB_ORIGIN)
    .send({ email: user.email, password: user.password });
  const cookie = (login.headers['set-cookie'] as unknown as string[])
    .map((c) => c.split(';')[0])
    .join('; ');
  const port = (server.address() as AddressInfo).port;
  const chunks: string[] = [];
  const res = await new Promise<http.IncomingMessage>((resolve) =>
    http.get({ port, path: '/api/v1/events', headers: { cookie } }, resolve),
  );
  open.push(res);
  res.setEncoding('utf8').on('data', (c: string) => chunks.push(c));
  return { res, cookie, text: () => chunks.join('') };
}
const settle = () => new Promise((r) => setTimeout(r, 100));

describe('GET /events', () => {
  it('requires a session', async () => {
    t = makeTestApp();
    const res = await request(t.app).get('/api/v1/events');
    expect(res.status).toBe(401);
  });

  it('streams item.changed with the new version to a signed-in user', async () => {
    t = makeTestApp();
    const author = await t.factory.user({ role: 'creator' });
    const alex = await t.factory.user({ role: 'reviewer' });
    const item = t.factory.item({ author, status: 'in_review', reviewer: alex });
    const s = await stream(alex);
    expect(s.res.headers['content-type']).toContain('text/event-stream');

    const agent = await t.agentFor(alex);
    await agent
      .post(`/api/v1/items/${item.id}/actions`)
      .send({ action: 'approve', expectedVersion: 1 });
    await settle();
    expect(s.text()).toContain('event: item.changed');
    expect(s.text()).toContain(`"id":${item.id}`);
    expect(s.text()).toContain('"version":2');
  });

  it("does not leak another creator's draft", async () => {
    t = makeTestApp();
    const me = await t.factory.user({ role: 'creator' });
    const other = await t.factory.user({ role: 'creator' });
    const spy = await stream(other);
    const mine = await stream(me);

    const agent = await t.agentFor(me);
    const created = await agent
      .post('/api/v1/items')
      .send({ title: 'Secret', description: '', assetUrls: ['https://x.example/a.png'] });
    await settle();
    expect(mine.text()).toContain(`"id":${created.body.id}`);
    expect(spy.text()).not.toContain(`"id":${created.body.id}`);
  });

  it("does not leak the deletion of another creator's draft", async () => {
    t = makeTestApp();
    const me = await t.factory.user({ role: 'creator' });
    const other = await t.factory.user({ role: 'creator' });
    const draft = t.factory.item({ author: me });
    const spy = await stream(other);
    const agent = await t.agentFor(me);
    await agent
      .post(`/api/v1/items/${draft.id}/actions`)
      .send({ action: 'delete', expectedVersion: 1 });
    await settle();
    expect(spy.text()).not.toContain(`"id":${draft.id}`);
  });

  it("ends a user's open stream when the Lead deactivates them", async () => {
    t = makeTestApp();
    const lead = await t.factory.user({ role: 'lead' });
    const erin = await t.factory.user({ role: 'creator' });
    const s = await stream(erin);
    const ended = new Promise((r) => s.res.once('end', r));
    const agent = await t.agentFor(lead);
    expect((await agent.post(`/api/v1/users/${erin.id}/deactivate`).send({})).status).toBe(200);
    await ended;
    expect(t.events.size()).toBe(0);
  });

  it("ends only that session's open stream on logout, leaving other sessions open", async () => {
    t = makeTestApp();
    const sam = await t.factory.user({ role: 'creator' });
    const s1 = await stream(sam);
    const s2 = await stream(sam);
    const s1Ended = new Promise((r) => s1.res.once('end', r));
    let s2Closed = false;
    s2.res.once('end', () => {
      s2Closed = true;
    });

    const out = await request(t.app)
      .post('/api/v1/auth/logout')
      .set('Origin', t.config.WEB_ORIGIN)
      .set('Cookie', s1.cookie)
      .send({});
    expect(out.status).toBe(204);
    await s1Ended;
    await settle();
    expect(s2Closed).toBe(false);
    expect(t.events.size()).toBe(1);
  });

  it("ends all of a user's open streams when they change their password", async () => {
    t = makeTestApp();
    const sam = await t.factory.user({ role: 'creator' });
    const s1 = await stream(sam);
    const s2 = await stream(sam);
    const bothEnded = Promise.all([
      new Promise((r) => s1.res.once('end', r)),
      new Promise((r) => s2.res.once('end', r)),
    ]);

    const changed = await request(t.app)
      .post('/api/v1/auth/change-password')
      .set('Origin', t.config.WEB_ORIGIN)
      .set('Cookie', s1.cookie)
      .send({
        currentPassword: sam.password,
        newPassword: 'New-strong-password-1',
        confirmPassword: 'New-strong-password-1',
      });
    expect(changed.status).toBe(200);
    await bothEnded;
    expect(t.events.size()).toBe(0);
  });

  it('disconnectAll ends every open stream so server.close finishes immediately', async () => {
    t = makeTestApp();
    const sam = await t.factory.user({ role: 'creator' });
    const alex = await t.factory.user({ role: 'reviewer' });
    const s1 = await stream(sam);
    const s2 = await stream(alex);
    expect(t.events.size()).toBe(2);

    const bothEnded = Promise.all([
      new Promise((r) => s1.res.once('end', r)),
      new Promise((r) => s2.res.once('end', r)),
    ]);
    t.events.disconnectAll();
    await bothEnded;
    expect(t.events.size()).toBe(0);

    // Close the server while keeping the client sockets untouched: must resolve promptly.
    const srv = server!;
    server = undefined;
    const closed = new Promise<void>((resolve, reject) =>
      srv.close((err) => (err ? reject(err) : resolve())),
    );
    srv.closeIdleConnections();
    await closed;
  });
});
