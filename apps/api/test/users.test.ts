import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { makeTestApp, type TestApp } from './helpers';

let t: TestApp;
afterEach(() => t?.close());

const login = (email: string, password: string) =>
  request(t.app)
    .post('/api/v1/auth/login')
    .set('Origin', t.config.WEB_ORIGIN)
    .send({ email, password });

describe('users (Lead only)', () => {
  it('forbids every /users route for a non-Lead with NOT_LEAD', async () => {
    t = makeTestApp();
    const creator = await t.factory.user({ role: 'creator' });
    const agent = await t.agentFor(creator);
    const calls = [
      agent.get('/api/v1/users'),
      agent.post('/api/v1/users').send({ name: 'X', email: 'x@upview.test', role: 'creator' }),
      agent.post(`/api/v1/users/${creator.id}/reset-password`).send({}),
      agent.post(`/api/v1/users/${creator.id}/deactivate`).send({}),
    ];
    for (const res of await Promise.all(calls)) {
      expect(res.status).toBe(403);
      expect(res.body).toMatchObject({ code: 'FORBIDDEN', reason: 'NOT_LEAD' });
    }
  });

  it('creates a user with a temporary password that must be changed', async () => {
    t = makeTestApp();
    const lead = await t.factory.user({ role: 'lead' });
    const agent = await t.agentFor(lead);
    const res = await agent
      .post('/api/v1/users')
      .send({ name: 'Nia', email: 'Nia@Upview.test', role: 'reviewer' });
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      email: 'nia@upview.test',
      role: 'reviewer',
      status: 'must_change_password',
    });
    expect(res.body.temporaryPassword).toHaveLength(16);
    const signIn = await login('nia@upview.test', res.body.temporaryPassword);
    expect(signIn.status).toBe(200);
    expect(signIn.body.mustChangePassword).toBe(true);
  });

  it('cannot create a Lead through the API', async () => {
    t = makeTestApp();
    const agent = await t.agentFor(await t.factory.user({ role: 'lead' }));
    const res = await agent
      .post('/api/v1/users')
      .send({ name: 'Boss', email: 'boss@upview.test', role: 'lead' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
  });

  it('rejects a duplicate email in a different case with 409 EMAIL_TAKEN', async () => {
    t = makeTestApp();
    await t.factory.user({ role: 'reviewer', email: 'alex@upview.test' });
    const agent = await t.agentFor(await t.factory.user({ role: 'lead' }));
    const res = await agent
      .post('/api/v1/users')
      .send({ name: 'Alex 2', email: 'ALEX@upview.test', role: 'reviewer' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('EMAIL_TAKEN');
  });

  it('lists users with their status', async () => {
    t = makeTestApp();
    await t.factory.user({ role: 'creator', mustChangePassword: true });
    await t.factory.user({ role: 'creator', active: false });
    const agent = await t.agentFor(await t.factory.user({ role: 'lead' }));
    const res = await agent.get('/api/v1/users');
    expect(res.status).toBe(200);
    expect(res.body.map((u: { status: string }) => u.status)).toEqual([
      'must_change_password',
      'deactivated',
      'active',
    ]);
    expect(JSON.stringify(res.body)).not.toMatch(/argon2/);
  });

  it('reset: old password fails, temporary one works, existing session dies', async () => {
    t = makeTestApp();
    const target = await t.factory.user({ role: 'creator' });
    const targetAgent = await t.agentFor(target);
    const agent = await t.agentFor(await t.factory.user({ role: 'lead' }));
    const res = await agent.post(`/api/v1/users/${target.id}/reset-password`).send({});
    expect(res.status).toBe(200);
    expect(res.body.user.status).toBe('must_change_password');
    expect((await login(target.email, target.password)).status).toBe(401);
    expect((await login(target.email, res.body.temporaryPassword)).status).toBe(200);
    expect((await targetAgent.get('/api/v1/auth/me')).status).toBe(401);
  });

  it('deactivate: session dies, user leaves /reviewers, lead cannot deactivate self', async () => {
    t = makeTestApp();
    const lead = await t.factory.user({ role: 'lead' });
    const reviewer = await t.factory.user({ role: 'reviewer' });
    const reviewerAgent = await t.agentFor(reviewer);
    const agent = await t.agentFor(lead);

    const before = await agent.get('/api/v1/reviewers');
    expect(before.body.map((r: { id: number }) => r.id).sort()).toEqual(
      [lead.id, reviewer.id].sort(),
    );

    const res = await agent.post(`/api/v1/users/${reviewer.id}/deactivate`).send({});
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('deactivated');
    expect((await reviewerAgent.get('/api/v1/auth/me')).status).toBe(401);
    expect((await login(reviewer.email, reviewer.password)).status).toBe(401);

    const after = await agent.get('/api/v1/reviewers');
    expect(after.body.map((r: { id: number }) => r.id)).toEqual([lead.id]);

    const self = await agent.post(`/api/v1/users/${lead.id}/deactivate`).send({});
    expect(self.status).toBe(422);
    expect(self.body.code).toBe('INVALID_TRANSITION');
  });

  it('404 for an unknown user id', async () => {
    t = makeTestApp();
    const agent = await t.agentFor(await t.factory.user({ role: 'lead' }));
    expect((await agent.post('/api/v1/users/999/deactivate').send({})).status).toBe(404);
  });
});
