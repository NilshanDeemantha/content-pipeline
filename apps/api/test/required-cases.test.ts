// The brief's "Required Test Cases", one test each, over HTTP. Case 5 (client error rollback)
// runs in the browser: tests/e2e/rollback.spec.ts.
import { afterEach, describe, expect, it } from 'vitest';
import { makeTestApp, type TestApp } from './helpers';

let t: TestApp;
afterEach(() => t?.close());

async function setup() {
  t = makeTestApp();
  const sam = await t.factory.user({ role: 'creator', name: 'Sam' });
  const alex = await t.factory.user({ role: 'reviewer', name: 'Alex' });
  const priya = await t.factory.user({ role: 'reviewer', name: 'Priya' });
  const marcus = await t.factory.user({ role: 'lead', name: 'Marcus' });
  const [a, b, c, d] = await Promise.all([sam, alex, priya, marcus].map((u) => t.agentFor(u)));
  return { sam, alex, priya, marcus, as: { sam: a!, alex: b!, priya: c!, marcus: d! } };
}

describe('Required test cases (brief)', () => {
  it('1. State Machine: draft → in_review succeeds and increments the version', async () => {
    const { sam, alex, as } = await setup();
    const item = t.factory.item({ author: sam, status: 'draft' });
    const res = await as.sam
      .post(`/api/v1/items/${item.id}/actions`)
      .send({ action: 'submit', expectedVersion: 1, reviewerId: alex.id });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'in_review', version: 2 });
  });

  it('2. State Machine Validation: draft → published (or approved) is 422 with a descriptive error', async () => {
    const { sam, as } = await setup();
    const item = t.factory.item({ author: sam, status: 'draft' });
    // Only the author can see a draft (others get 404), so the author sends the illegal moves.
    for (const action of ['publish', 'approve'] as const) {
      const res = await as.sam
        .post(`/api/v1/items/${item.id}/actions`)
        .send({ action, expectedVersion: 1 });
      expect(res.status).toBe(422);
      expect(res.headers['content-type']).toContain('application/problem+json');
      expect(res.body.code).toBe('INVALID_TRANSITION');
      expect(res.body.detail).toEqual(expect.any(String));
    }
    // A client-chosen status is never accepted either.
    const direct = await as.sam
      .patch(`/api/v1/items/${item.id}`)
      .send({ expectedVersion: 1, status: 'published' });
    expect(direct.status).toBe(400);
    const after = await as.sam.get(`/api/v1/items/${item.id}`);
    expect(after.body).toMatchObject({ status: 'draft', version: 1 });
  });

  it('3. Optimistic Concurrency: two updates with the same version → one success, one 409', async () => {
    const { sam, alex, as } = await setup();
    const item = t.factory.item({ author: sam, status: 'in_review', reviewer: alex });
    const [x, y] = await Promise.all([
      as.alex
        .post(`/api/v1/items/${item.id}/actions`)
        .send({ action: 'request_changes', expectedVersion: 1, comment: 'Fix the copy' }),
      as.alex
        .post(`/api/v1/items/${item.id}/actions`)
        .send({ action: 'approve', expectedVersion: 1 }),
    ]);
    expect([x.status, y.status].sort()).toEqual([200, 409]);
    const won = [x, y].find((r) => r.status === 200)!;
    const lost = [x, y].find((r) => r.status === 409)!;
    expect(won.body.version).toBe(2);
    expect(lost.body.code).toBe('VERSION_CONFLICT');
    expect(lost.body.current).toMatchObject({ version: 2, status: won.body.status });
  });

  it('4. Audit Trail Integrity: a transition writes timestamp, actor, prior and new status, comment', async () => {
    const { sam, alex, as } = await setup();
    const item = t.factory.item({ author: sam, status: 'in_review', reviewer: alex });
    const res = await as.alex
      .post(`/api/v1/items/${item.id}/actions`)
      .send({ action: 'request_changes', expectedVersion: 1, comment: 'Fix the copy' });
    expect(res.status).toBe(200);
    const last = res.body.audit.at(-1);
    expect(last).toMatchObject({
      actor: { id: alex.id, name: 'Alex' },
      fromStatus: 'in_review',
      toStatus: 'changes_requested',
      comment: 'Fix the copy',
      version: 2,
    });
    expect(last.createdAt).toBe('2026-06-01T09:00:00.000Z'); // the test app's clock
  });
});
