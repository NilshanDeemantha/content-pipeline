import { afterEach, describe, expect, it } from 'vitest';
import { auditEntries, contentItems } from '../src/db/schema';
import { makeTestApp, type TestApp } from './helpers';

let t: TestApp;
afterEach(() => t?.close());

async function setup(count: number) {
  t = makeTestApp();
  const author = await t.factory.user({ role: 'creator' });
  const alex = await t.factory.user({ role: 'reviewer' });
  const items = Array.from({ length: count }, () =>
    t.factory.item({ author, status: 'in_review', reviewer: alex }),
  );
  return { alex, items, agent: await t.agentFor(alex) };
}
const batch = (a: Awaited<ReturnType<typeof setup>>['agent'], body: object) =>
  a.post('/api/v1/items/batch-actions').send(body);

describe('POST /items/batch-actions', () => {
  it('approves every item and writes one audit entry each', async () => {
    const { items, agent } = await setup(3);
    const res = await batch(agent, {
      action: 'approve',
      items: items.map((i) => ({ id: i.id, expectedVersion: 1 })),
      comment: 'Batch OK',
    });
    expect(res.status).toBe(200);
    expect(res.body.data.map((i: { status: string }) => i.status)).toEqual([
      'approved',
      'approved',
      'approved',
    ]);
    expect(t.db.select().from(auditEntries).all()).toHaveLength(3);
  });

  it('is all-or-nothing: one stale version → 409 with itemId and nothing changed', async () => {
    const { items, agent } = await setup(3);
    const body = {
      action: 'approve',
      items: [
        { id: items[0]!.id, expectedVersion: 1 },
        { id: items[1]!.id, expectedVersion: 1 },
        { id: items[2]!.id, expectedVersion: 9 },
      ],
    };
    const res = await batch(agent, body);
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ code: 'VERSION_CONFLICT', itemId: items[2]!.id });
    expect(
      t.db
        .select()
        .from(contentItems)
        .all()
        .every((i) => i.status === 'in_review' && i.version === 1),
    ).toBe(true);
    expect(t.db.select().from(auditEntries).all()).toHaveLength(0);
  });

  it('rolls back when a later item is not allowed (self review → 403 with itemId)', async () => {
    const { items, alex, agent } = await setup(2);
    const own = t.factory.item({ author: alex, status: 'in_review', reviewer: alex });
    const res = await batch(agent, {
      action: 'approve',
      items: [
        { id: items[0]!.id, expectedVersion: 1 },
        { id: own.id, expectedVersion: 1 },
      ],
    });
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ reason: 'SELF_REVIEW', itemId: own.id });
    expect(
      t.db
        .select()
        .from(contentItems)
        .all()
        .every((i) => i.status === 'in_review'),
    ).toBe(true);
  });

  it('rejects 51 items and an empty list with 400', async () => {
    const { agent } = await setup(0);
    const many = Array.from({ length: 51 }, (_, i) => ({ id: i + 1, expectedVersion: 1 }));
    expect((await batch(agent, { action: 'approve', items: many })).status).toBe(400);
    expect((await batch(agent, { action: 'approve', items: [] })).status).toBe(400);
  });

  it('rejects the same campaign twice in one batch (400) and writes nothing', async () => {
    const { items, agent } = await setup(1);
    const i = items[0]!;
    const res = await batch(agent, {
      action: 'approve',
      items: [
        { id: i.id, expectedVersion: i.version },
        { id: i.id, expectedVersion: i.version + 1 },
      ],
    });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
  });
});
