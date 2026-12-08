import { eq } from 'drizzle-orm';
import { afterEach, describe, expect, it } from 'vitest';
import { auditEntries, contentItems } from '../src/db/schema';
import { makeTestApp, type TestApp, type TestUser } from './helpers';

let t: TestApp;
afterEach(() => t?.close());

type Agent = Awaited<ReturnType<TestApp['agentFor']>>;
type Cast = { sam: TestUser; alex: TestUser; priya: TestUser; marcus: TestUser; other: TestUser };

async function setup() {
  t = makeTestApp();
  const cast: Cast = {
    sam: await t.factory.user({ role: 'creator', name: 'Sam' }),
    alex: await t.factory.user({ role: 'reviewer', name: 'Alex' }),
    priya: await t.factory.user({ role: 'reviewer', name: 'Priya' }),
    marcus: await t.factory.user({ role: 'lead', name: 'Marcus' }),
    other: await t.factory.user({ role: 'creator', name: 'Dan' }),
  };
  const agents = {
    sam: await t.agentFor(cast.sam),
    alex: await t.agentFor(cast.alex),
    priya: await t.agentFor(cast.priya),
    marcus: await t.agentFor(cast.marcus),
    other: await t.agentFor(cast.other),
  };
  return { cast, agents };
}

const act = (a: Agent, id: number, body: object) =>
  a.post(`/api/v1/items/${id}/actions`).send(body);
const edit = (a: Agent, id: number, body: object) => a.patch(`/api/v1/items/${id}`).send(body);
const auditCount = (id: number) =>
  t.db.select().from(auditEntries).where(eq(auditEntries.itemId, id)).all().length;
const NEW = {
  title: 'Black Friday banner',
  description: 'Hero',
  assetUrls: ['https://cdn.example.com/bf.png'],
};

describe('create', () => {
  it('creates a Draft at version 1 with a null → draft audit entry', async () => {
    const { agents, cast } = await setup();
    const res = await agents.sam.post('/api/v1/items').send(NEW);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      status: 'draft',
      version: 1,
      code: 'CMP-101',
      author: { id: cast.sam.id },
    });
    const [entry] = t.db.select().from(auditEntries).all();
    expect(entry).toMatchObject({
      type: 'transition',
      fromStatus: null,
      toStatus: 'draft',
      version: 1,
    });
  });
  it('ignores any attempt to choose the status (400) and refuses non-creators (403 NOT_CREATOR)', async () => {
    const { agents } = await setup();
    expect(
      (await agents.sam.post('/api/v1/items').send({ ...NEW, status: 'published' })).status,
    ).toBe(400);
    const res = await agents.marcus.post('/api/v1/items').send(NEW);
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ code: 'FORBIDDEN', reason: 'NOT_CREATOR' });
  });
});

describe('the state machine cannot be bypassed', () => {
  it('PATCH with status: published → 400', async () => {
    const { agents, cast } = await setup();
    const item = t.factory.item({ author: cast.sam, status: 'draft' });
    const res = await edit(agents.sam, item.id, { expectedVersion: 1, status: 'published' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
    expect(t.db.select().from(contentItems).where(eq(contentItems.id, item.id)).get()?.status).toBe(
      'draft',
    );
  });
  it('unknown action and request_changes without a comment → 400', async () => {
    const { agents, cast } = await setup();
    const item = t.factory.item({ author: cast.sam, status: 'in_review', reviewer: cast.alex });
    expect(
      (await act(agents.alex, item.id, { action: 'publish_now', expectedVersion: 1 })).status,
    ).toBe(400);
    expect(
      (await act(agents.alex, item.id, { action: 'request_changes', expectedVersion: 1 })).status,
    ).toBe(400);
  });
});

describe('order of checks: 404 → 409 → 422 → 403', () => {
  it('walks the order', async () => {
    const { agents, cast } = await setup();
    const inReview = t.factory.item({
      author: cast.sam,
      status: 'in_review',
      reviewer: cast.alex,
      version: 5,
    });
    const changes = t.factory.item({
      author: cast.sam,
      status: 'changes_requested',
      reviewer: cast.alex,
      version: 2,
    });
    expect((await act(agents.alex, 9999, { action: 'approve', expectedVersion: 99 })).status).toBe(
      404,
    );
    const stale = await act(agents.other, inReview.id, { action: 'approve', expectedVersion: 1 });
    expect(stale.status).toBe(409);
    const role = await act(agents.other, inReview.id, { action: 'approve', expectedVersion: 5 });
    expect(role.status).toBe(403);
    expect(role.body.reason).toBe('NOT_REVIEWER');
    const status = await act(agents.alex, changes.id, { action: 'approve', expectedVersion: 2 });
    expect(status.status).toBe(422);
    expect(status.body.code).toBe('INVALID_TRANSITION');
  });
  it('edits follow the same order: not editable (422) before not the author (403)', async () => {
    const { agents, cast } = await setup();
    const live = t.factory.item({ author: cast.sam, status: 'published' });
    const notEditable = await agents.alex
      .patch(`/api/v1/items/${live.id}`)
      .send({ title: 'Mine now', expectedVersion: 1 });
    expect(notEditable.status).toBe(422);
    const changesBy = t.factory.item({
      author: cast.sam,
      status: 'changes_requested',
      reviewer: cast.alex,
    });
    const notAuthor = await agents.alex
      .patch(`/api/v1/items/${changesBy.id}`)
      .send({ title: 'Mine now', expectedVersion: 1 });
    expect(notAuthor.status).toBe(403);
    expect(notAuthor.body.reason).toBe('NOT_AUTHOR');
  });
  it('another user’s draft is 404 even with a stale version', async () => {
    const { agents, cast } = await setup();
    const draft = t.factory.item({ author: cast.sam, status: 'draft' });
    expect(
      (await act(agents.alex, draft.id, { action: 'approve', expectedVersion: 7 })).status,
    ).toBe(404);
  });
});

describe('version conflicts', () => {
  it('a stale expectedVersion is 409 and carries the current item', async () => {
    const { agents, cast } = await setup();
    const item = t.factory.item({
      author: cast.sam,
      status: 'in_review',
      reviewer: cast.alex,
      version: 4,
    });
    const res = await act(agents.alex, item.id, { action: 'approve', expectedVersion: 3 });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VERSION_CONFLICT');
    expect(res.body.current).toMatchObject({ id: item.id, version: 4, status: 'in_review' });
    expect(res.body.current.audit).toBeDefined();
  });
});

describe('full happy path over HTTP', () => {
  it('create → submit → approve → request changes → edit → resubmit → approve → publish', async () => {
    const { agents, cast } = await setup();
    const created = await agents.sam.post('/api/v1/items').send(NEW);
    const id = created.body.id as number;
    let version = 1;
    const step = async (
      res: { status: number; body: { status: string; version: number } },
      status: string,
    ) => {
      expect(res.status).toBe(200);
      expect(res.body.status).toBe(status);
      version += 1;
      expect(res.body.version).toBe(version);
    };
    await step(
      await act(agents.sam, id, {
        action: 'submit',
        expectedVersion: version,
        reviewerId: cast.alex.id,
      }),
      'in_review',
    );
    await step(
      await act(agents.priya, id, { action: 'approve', expectedVersion: version }),
      'partially_approved',
    );
    await step(
      await act(agents.alex, id, {
        action: 'request_changes',
        expectedVersion: version,
        comment: 'Fix the copy',
      }),
      'changes_requested',
    );
    await step(
      await edit(agents.sam, id, { expectedVersion: version, title: 'Black Friday banner v2' }),
      'changes_requested',
    );
    await step(
      await act(agents.sam, id, { action: 'resubmit', expectedVersion: version }),
      'in_review',
    );
    await step(
      await act(agents.alex, id, { action: 'approve', expectedVersion: version }),
      'approved',
    );
    const published = await act(agents.marcus, id, { action: 'publish', expectedVersion: version });
    await step(published, 'published');
    expect(auditCount(id)).toBe(8);
    expect(published.body.audit.map((a: { version: number }) => a.version)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ]);
  });
});

describe('moves', () => {
  it('withdraw from in_review → draft keeps the reviewer; from approved → 422', async () => {
    const { agents, cast } = await setup();
    const a = t.factory.item({ author: cast.sam, status: 'in_review', reviewer: cast.alex });
    const ok = await act(agents.sam, a.id, { action: 'withdraw', expectedVersion: 1 });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ status: 'draft', reviewer: { id: cast.alex.id } });
    expect(ok.body.audit.at(-1).comment).toBe('Withdrawn by author');
    const b = t.factory.item({ author: cast.sam, status: 'approved', reviewer: cast.alex });
    expect((await act(agents.sam, b.id, { action: 'withdraw', expectedVersion: 1 })).status).toBe(
      422,
    );
  });

  it('delete: Draft → deleted (then 404); not in Draft → 422', async () => {
    const { agents, cast } = await setup();
    const d = t.factory.item({ author: cast.sam, status: 'draft' });
    expect((await act(agents.sam, d.id, { action: 'delete', expectedVersion: 1 })).status).toBe(
      200,
    );
    expect((await agents.sam.get(`/api/v1/items/${d.id}`)).status).toBe(404);
    const r = t.factory.item({ author: cast.sam, status: 'in_review', reviewer: cast.alex });
    expect((await act(agents.sam, r.id, { action: 'delete', expectedVersion: 1 })).status).toBe(
      422,
    );
  });

  it('only the Lead publishes', async () => {
    const { agents, cast } = await setup();
    t.factory.item({ author: cast.sam, status: 'approved', reviewer: cast.alex });
    const item = t.factory.item({ author: cast.sam, status: 'approved', reviewer: cast.alex });
    t.factory.review({ item, reviewer: cast.alex, verdict: 'approve' });
    const res = await act(agents.alex, item.id, { action: 'publish', expectedVersion: 1 });
    expect(res.body).toMatchObject({ code: 'FORBIDDEN', reason: 'NOT_LEAD' });
    expect(
      (await act(agents.marcus, item.id, { action: 'publish', expectedVersion: 1 })).status,
    ).toBe(200);
  });

  it('records the assigned reviewer on submit and rejects an inactive or author reviewer (422)', async () => {
    const { agents, cast } = await setup();
    const off = await t.factory.user({ role: 'reviewer', active: false });
    const d = t.factory.item({ author: cast.sam, status: 'draft' });
    for (const reviewerId of [off.id, cast.sam.id, 9999]) {
      const res = await act(agents.sam, d.id, { action: 'submit', expectedVersion: 1, reviewerId });
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('INVALID_REVIEWER');
    }
    const ok = await act(agents.sam, d.id, {
      action: 'submit',
      expectedVersion: 1,
      reviewerId: cast.alex.id,
    });
    expect(ok.body.reviewer.id).toBe(cast.alex.id);
  });

  it('change reviewer after the assigned approved → partially_approved', async () => {
    const { agents, cast } = await setup();
    const item = t.factory.item({ author: cast.sam, status: 'approved', reviewer: cast.alex });
    t.factory.review({ item, reviewer: cast.alex, verdict: 'approve' });
    const res = await act(agents.sam, item.id, {
      action: 'change_reviewer',
      expectedVersion: 1,
      reviewerId: cast.priya.id,
    });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('partially_approved');
    expect(res.body.missing).toEqual([{ id: cast.priya.id, name: 'Priya' }]);
    expect(res.body.audit.at(-1)).toMatchObject({
      type: 'assign',
      changes: { reviewer: { from: 'Alex', to: 'Priya' } },
    });
  });

  it('change reviewer to an inactive user → 422; away from a deactivated reviewer → 200', async () => {
    const { agents, cast } = await setup();
    const off = await t.factory.user({ role: 'reviewer', active: false });
    const item = t.factory.item({ author: cast.sam, status: 'in_review', reviewer: off });
    const bad = await act(agents.sam, item.id, {
      action: 'change_reviewer',
      expectedVersion: 1,
      reviewerId: off.id,
    });
    expect(bad.status).toBe(422);
    const ok = await act(agents.sam, item.id, {
      action: 'change_reviewer',
      expectedVersion: 1,
      reviewerId: cast.alex.id,
    });
    expect(ok.status).toBe(200);
    expect(ok.body.reviewer.id).toBe(cast.alex.id);
  });

  it('each review writes one review row and one audit entry', async () => {
    const { agents, cast } = await setup();
    const item = t.factory.item({ author: cast.sam, status: 'in_review', reviewer: cast.alex });
    await act(agents.alex, item.id, {
      action: 'approve',
      expectedVersion: 1,
      comment: 'Looks good',
    });
    expect(auditCount(item.id)).toBe(1);
    const detail = (await agents.alex.get(`/api/v1/items/${item.id}`)).body;
    expect(detail.audit[0]).toMatchObject({
      type: 'review',
      comment: 'Looks good',
      fromStatus: 'in_review',
      toStatus: 'approved',
    });
  });
});

describe('edit', () => {
  it('is allowed in draft and changes_requested, 422 elsewhere', async () => {
    const { agents, cast } = await setup();
    for (const status of ['draft', 'changes_requested'] as const) {
      const i = t.factory.item({ author: cast.sam, status });
      expect(
        (await edit(agents.sam, i.id, { expectedVersion: 1, title: 'New title' })).status,
        status,
      ).toBe(200);
    }
    for (const status of ['in_review', 'partially_approved', 'approved', 'published'] as const) {
      const i = t.factory.item({ author: cast.sam, status, reviewer: cast.alex });
      const res = await edit(agents.sam, i.id, { expectedVersion: 1, title: 'New title' });
      expect(res.status, status).toBe(422);
    }
  });
  it('403 for a non-author', async () => {
    const { agents, cast } = await setup();
    const i = t.factory.item({
      author: cast.sam,
      status: 'changes_requested',
      reviewer: cast.alex,
    });
    const res = await edit(agents.other, i.id, { expectedVersion: 1, title: 'Hijack' });
    expect(res.status).toBe(403);
    expect(res.body.reason).toBe('NOT_AUTHOR');
  });
  it('a no-op edit keeps the version and writes no audit entry', async () => {
    const { agents, cast } = await setup();
    const i = t.factory.item({ author: cast.sam, status: 'draft', title: 'Same title' });
    const res = await edit(agents.sam, i.id, { expectedVersion: 1, title: 'Same title' });
    expect(res.status).toBe(200);
    expect(res.body.version).toBe(1);
    expect(auditCount(i.id)).toBe(0);
  });
  it('a campaign takes 1 to 3 assets, and a changed list is audited one per line', async () => {
    const { agents, cast } = await setup();
    const many = ['a', 'b', 'c', 'd'].map((x) => `https://cdn.example.com/${x}.png`);
    expect((await agents.sam.post('/api/v1/items').send({ ...NEW, assetUrls: many })).status).toBe(
      400,
    );
    expect((await agents.sam.post('/api/v1/items').send({ ...NEW, assetUrls: [] })).status).toBe(
      400,
    );

    const i = t.factory.item({ author: cast.sam, status: 'draft' });
    const res = await edit(agents.sam, i.id, { expectedVersion: 1, assetUrls: many.slice(0, 3) });
    expect(res.status).toBe(200);
    expect(res.body.assetUrls).toEqual(many.slice(0, 3));
    expect(res.body.assetUrl).toBe(many[0]);
    const [entry] = t.db.select().from(auditEntries).where(eq(auditEntries.itemId, i.id)).all();
    expect(entry!.changes).toEqual({
      assetUrls: { from: 'https://cdn.example.com/a.png', to: many.slice(0, 3).join('\n') },
    });
  });
  it('audits only the changed fields, old → new', async () => {
    const { agents, cast } = await setup();
    const i = t.factory.item({ author: cast.sam, status: 'draft', title: 'Old title' });
    const res = await edit(agents.sam, i.id, {
      expectedVersion: 1,
      title: 'New title',
      assetUrls: ['https://cdn.example.com/a.png'],
    });
    expect(res.body.version).toBe(2);
    const [entry] = t.db.select().from(auditEntries).where(eq(auditEntries.itemId, i.id)).all();
    expect(entry).toMatchObject({
      type: 'edit',
      version: 2,
      changes: { title: { from: 'Old title', to: 'New title' } },
    });
    expect(Object.keys(entry!.changes!)).toEqual(['title']);
  });
  it('stale version → 409', async () => {
    const { agents, cast } = await setup();
    const i = t.factory.item({ author: cast.sam, status: 'draft', version: 3 });
    const res = await edit(agents.sam, i.id, { expectedVersion: 1, title: 'New title' });
    expect(res.status).toBe(409);
    expect(res.body.current.version).toBe(3);
  });
});

describe('approvals belong to the content they approved', () => {
  it('withdraw → rewrite → resubmit → switch back to the old approver does NOT approve', async () => {
    const { cast, agents } = await setup();
    const created = await agents.sam.post('/api/v1/items').send(NEW);
    const id = created.body.id as number;
    let v = created.body.version as number;
    const step = async (a: Agent, body: object) => {
      const res = await act(a, id, { ...body, expectedVersion: v });
      expect(res.status, JSON.stringify(res.body)).toBe(200);
      v = res.body.version;
      return res.body;
    };
    await step(agents.sam, { action: 'submit', reviewerId: cast.alex.id });
    expect((await step(agents.alex, { action: 'approve' })).status).toBe('approved');
    await step(agents.sam, { action: 'change_reviewer', reviewerId: cast.priya.id });
    expect((await step(agents.sam, { action: 'withdraw' })).status).toBe('draft');

    const e = await edit(agents.sam, id, { expectedVersion: v, title: 'Completely different' });
    expect(e.status).toBe(200);
    v = e.body.version;

    await step(agents.sam, { action: 'submit', reviewerId: cast.priya.id });
    const back = await step(agents.sam, { action: 'change_reviewer', reviewerId: cast.alex.id });
    // Alex approved the OLD content (v1); the rewritten v2 needs a fresh approval.
    expect(back.status).toBe('in_review');
    expect(back.revision).toBe(2);
    expect(back.approvals).toBe(0);
    expect((await step(agents.alex, { action: 'approve' })).status).toBe('approved');
  });

  it('withdraw and resubmit WITHOUT edits keeps the approval (same content)', async () => {
    const { cast, agents } = await setup();
    const created = await agents.sam.post('/api/v1/items').send(NEW);
    const id = created.body.id as number;
    let v = created.body.version as number;
    const step = async (a: Agent, body: object) => {
      const res = await act(a, id, { ...body, expectedVersion: v });
      expect(res.status, JSON.stringify(res.body)).toBe(200);
      v = res.body.version;
      return res.body;
    };
    await step(agents.sam, { action: 'submit', reviewerId: cast.alex.id });
    await step(agents.alex, { action: 'approve' });
    await step(agents.sam, { action: 'change_reviewer', reviewerId: cast.priya.id });
    await step(agents.sam, { action: 'withdraw' });
    await step(agents.sam, { action: 'submit', reviewerId: cast.priya.id });
    const back = await step(agents.sam, { action: 'change_reviewer', reviewerId: cast.alex.id });
    expect(back.revision).toBe(1);
    expect(back.status).toBe('approved');
  });
});
