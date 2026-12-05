import { afterEach, expect, it } from 'vitest';
import { makeTestApp, type TestApp } from './helpers';

let t: TestApp;
afterEach(() => t?.close());

it('two simultaneous approves with the same version → exactly one 200 and one 409', async () => {
  t = makeTestApp();
  const author = await t.factory.user({ role: 'creator' });
  const alex = await t.factory.user({ role: 'reviewer' });
  const priya = await t.factory.user({ role: 'reviewer' });
  const item = t.factory.item({ author, status: 'in_review', reviewer: alex });
  const [a, b] = await Promise.all([t.agentFor(alex), t.agentFor(priya)]);
  const body = { action: 'approve', expectedVersion: 1 };
  const res = await Promise.all([
    a.post(`/api/v1/items/${item.id}/actions`).send(body),
    b.post(`/api/v1/items/${item.id}/actions`).send(body),
  ]);
  expect(res.map((r) => r.status).sort()).toEqual([200, 409]);
  const loser = res.find((r) => r.status === 409)!;
  expect(loser.body.current.version).toBe(2);
});

it('two simultaneous edits with the same version → exactly one 200 and one 409', async () => {
  t = makeTestApp();
  const author = await t.factory.user({ role: 'creator' });
  const item = t.factory.item({ author, status: 'draft' });
  const [tab1, tab2] = await Promise.all([t.agentFor(author), t.agentFor(author)]);
  const res = await Promise.all([
    tab1.patch(`/api/v1/items/${item.id}`).send({ expectedVersion: 1, title: 'From tab one' }),
    tab2.patch(`/api/v1/items/${item.id}`).send({ expectedVersion: 1, title: 'From tab two' }),
  ]);
  expect(res.map((r) => r.status).sort()).toEqual([200, 409]);
});
