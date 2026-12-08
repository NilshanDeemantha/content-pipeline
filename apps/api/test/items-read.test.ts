import { afterEach, describe, expect, it } from 'vitest';
import { matchesSearch, normalizeQuery } from '@upview/shared';
import { auditEntries } from '../src/db/schema';
import { makeTestApp, type TestApp } from './helpers';

let t: TestApp;
afterEach(() => t?.close());

const ids = (body: { data: { id: number }[] }) => body.data.map((i) => i.id);

describe('GET /items?scope=active', () => {
  it('has my drafts, never another user’s draft, and never deleted or published items', async () => {
    t = makeTestApp();
    const me = await t.factory.user({ role: 'creator' });
    const other = await t.factory.user({ role: 'creator' });
    const mine = t.factory.item({ author: me, status: 'draft' });
    const theirs = t.factory.item({ author: other, status: 'draft' });
    const review = t.factory.item({ author: other, status: 'in_review' });
    const gone = t.factory.item({ author: me, status: 'deleted' });
    const live = t.factory.item({ author: other, status: 'published' });
    const res = await (await t.agentFor(me)).get('/api/v1/items?scope=active');
    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(expect.arrayContaining([mine.id, review.id]));
    expect(ids(res.body)).not.toContain(theirs.id);
    expect(ids(res.body)).not.toContain(gone.id);
    expect(ids(res.body)).not.toContain(live.id);
    expect(res.body.truncated).toBe(false);
  });

  it('even the Lead cannot see someone’s draft', async () => {
    t = makeTestApp();
    const author = await t.factory.user({ role: 'creator' });
    const lead = await t.factory.user({ role: 'lead' });
    const draft = t.factory.item({ author, status: 'draft' });
    const res = await (await t.agentFor(lead)).get('/api/v1/items?scope=active');
    expect(ids(res.body)).not.toContain(draft.id);
  });

  it('rejects any other query shape with 400', async () => {
    t = makeTestApp();
    const agent = await t.agentFor(await t.factory.user({ role: 'creator' }));
    for (const q of [
      'status=deleted',
      'status=draft&author=1',
      'status=in_review&authorId=abc',
      'scope=active&status=published',
      '',
      'scope=all',
    ]) {
      const res = await agent.get(`/api/v1/items?${q}`);
      expect(res.status, q).toBe(400);
      expect(res.body.code).toBe('VALIDATION_FAILED');
    }
  });

  it('caps at 500 and says truncated', async () => {
    t = makeTestApp();
    const author = await t.factory.user({ role: 'creator' });
    for (let i = 0; i < 501; i++) t.factory.item({ author, status: 'in_review' });
    const res = await (await t.agentFor(author)).get('/api/v1/items?scope=active');
    expect(res.body.data).toHaveLength(500);
    expect(res.body.truncated).toBe(true);
  });
});

describe('GET /items?status=published', () => {
  it('pages with correct totals and a stable order even when updated_at ties', async () => {
    t = makeTestApp();
    const author = await t.factory.user({ role: 'creator' });
    for (let i = 0; i < 15; i++) t.factory.item({ author, status: 'published' });
    const agent = await t.agentFor(author);
    const p1 = await agent.get('/api/v1/items?status=published&page=1&pageSize=12');
    const p2 = await agent.get('/api/v1/items?status=published&page=2&pageSize=12');
    expect(p1.body.data).toHaveLength(12);
    expect(p1.body.page).toEqual({ page: 1, pageSize: 12, total: 15, totalPages: 2 });
    expect(p2.body.data).toHaveLength(3);
    const all = [...ids(p1.body), ...ids(p2.body)];
    expect(new Set(all).size).toBe(15);
    expect(all).toEqual([...all].sort((a, b) => b - a));
  });

  it('defaults to page 1, pageSize 12 and rejects pageSize 1000', async () => {
    t = makeTestApp();
    const agent = await t.agentFor(await t.factory.user({ role: 'creator' }));
    const ok = await agent.get('/api/v1/items?status=published');
    expect(ok.body.page).toMatchObject({ page: 1, pageSize: 12 });
    expect((await agent.get('/api/v1/items?status=published&pageSize=1000')).status).toBe(400);
  });

  it('searches % literally', async () => {
    t = makeTestApp();
    const author = await t.factory.user({ role: 'creator' });
    const hit = t.factory.item({ author, status: 'published', title: '50% off summer' });
    t.factory.item({ author, status: 'published', title: '500 reasons' });
    const res = await (await t.agentFor(author)).get('/api/v1/items?status=published&q=50%25');
    expect(ids(res.body)).toEqual([hit.id]);
  });

  it('matches the same items as the shared client rule', async () => {
    t = makeTestApp();
    const author = await t.factory.user({ role: 'creator' });
    const titles = ['Black Friday', 'friday_sale', 'Spring 100%', 'Display ads', 'x'.repeat(3)];
    const rows = titles.map((title) => t.factory.item({ author, status: 'published', title }));
    const agent = await t.agentFor(author);
    for (const q of ['  #CMP-104 ', 'FRIDAY', 'cmp-10', '_', '%']) {
      const res = await agent.get('/api/v1/items').query({ status: 'published', q, pageSize: 50 });
      const want = rows
        .filter((r) => matchesSearch({ code: `CMP-${r.id}`, title: r.title }, normalizeQuery(q)))
        .map((r) => r.id)
        .sort((a, b) => a - b);
      expect(
        ids(res.body).sort((a, b) => a - b),
        `q=${JSON.stringify(q)}`,
      ).toEqual(want);
    }
  });
});

describe('GET /items?status=…&authorId=… (server-side filter)', () => {
  it('filters by status and author, and still hides other people’s drafts', async () => {
    t = makeTestApp();
    const me = await t.factory.user({ role: 'creator' });
    const other = await t.factory.user({ role: 'creator' });
    const mineInReview = t.factory.item({ author: me, status: 'in_review' });
    const theirsInReview = t.factory.item({ author: other, status: 'in_review' });
    t.factory.item({ author: me, status: 'approved' });
    const myDraft = t.factory.item({ author: me, status: 'draft' });
    t.factory.item({ author: other, status: 'draft' });
    const agent = await t.agentFor(me);

    const inReview = await agent.get('/api/v1/items?status=in_review');
    expect(inReview.status).toBe(200);
    expect(ids(inReview.body).sort()).toEqual([mineInReview.id, theirsInReview.id].sort());
    expect(inReview.body.page.total).toBe(2);

    const byOther = await agent.get(`/api/v1/items?status=in_review&authorId=${other.id}`);
    expect(ids(byOther.body)).toEqual([theirsInReview.id]);

    expect(ids((await agent.get('/api/v1/items?status=draft')).body)).toEqual([myDraft.id]);
    const theirDrafts = await agent.get(`/api/v1/items?status=draft&authorId=${other.id}`);
    expect(theirDrafts.body.data).toEqual([]);
    expect(theirDrafts.body.page.total).toBe(0);
  });
});

describe('GET /items/:id', () => {
  it('404s for another user’s draft, a deleted item and a non-numeric id', async () => {
    t = makeTestApp();
    const author = await t.factory.user({ role: 'creator' });
    const viewer = await t.factory.user({ role: 'reviewer' });
    const draft = t.factory.item({ author, status: 'draft' });
    const gone = t.factory.item({ author, status: 'deleted' });
    const agent = await t.agentFor(viewer);
    expect((await agent.get(`/api/v1/items/${draft.id}`)).status).toBe(404);
    expect((await (await t.agentFor(author)).get(`/api/v1/items/${gone.id}`)).status).toBe(404);
    expect((await agent.get('/api/v1/items/abc')).status).toBe(404);
  });

  it('returns reviewers, missing, audit (oldest first) and role-specific allowedActions', async () => {
    t = makeTestApp();
    const author = await t.factory.user({ role: 'creator', name: 'Sam' });
    const assigned = await t.factory.user({ role: 'reviewer', name: 'Alex' });
    const lead = await t.factory.user({ role: 'lead', name: 'Marcus' });
    const item = t.factory.item({
      author,
      status: 'partially_approved',
      reviewer: assigned,
      version: 3,
    });
    t.factory.review({ item, reviewer: lead, verdict: 'approve' });
    t.db
      .insert(auditEntries)
      .values([
        {
          itemId: item.id,
          actorId: author.id,
          type: 'transition',
          fromStatus: null,
          toStatus: 'draft',
          version: 1,
          createdAt: new Date(1000),
        },
        {
          itemId: item.id,
          actorId: lead.id,
          type: 'review',
          fromStatus: 'in_review',
          toStatus: 'partially_approved',
          version: 3,
          createdAt: new Date(3000),
        },
        {
          itemId: item.id,
          actorId: author.id,
          type: 'transition',
          fromStatus: 'draft',
          toStatus: 'in_review',
          version: 2,
          createdAt: new Date(2000),
        },
      ])
      .run();

    const asAuthor = await (await t.agentFor(author)).get(`/api/v1/items/${item.id}`);
    expect(asAuthor.status).toBe(200);
    expect(asAuthor.body.code).toBe(`CMP-${item.id}`);
    expect(asAuthor.body.reviewers).toEqual(
      expect.arrayContaining([
        { id: assigned.id, name: 'Alex', assigned: true, verdict: null },
        { id: lead.id, name: 'Marcus', assigned: false, verdict: 'approve' },
      ]),
    );
    expect(asAuthor.body.missing).toEqual([{ id: assigned.id, name: 'Alex' }]);
    expect(asAuthor.body.audit.map((a: { version: number }) => a.version)).toEqual([1, 2, 3]);
    expect(asAuthor.body.approvals).toBe(1);

    const allowed = (body: { allowedActions: { action: string; allowed: boolean }[] }) =>
      body.allowedActions.filter((a) => a.allowed).map((a) => a.action);
    const asReviewer = await (await t.agentFor(assigned)).get(`/api/v1/items/${item.id}`);
    expect(allowed(asAuthor.body)).toEqual(expect.arrayContaining(['withdraw', 'change_reviewer']));
    expect(allowed(asReviewer.body)).toEqual(
      expect.arrayContaining(['approve', 'request_changes']),
    );
    expect(allowed(asReviewer.body)).not.toContain('withdraw');
    const asLead = await (await t.agentFor(lead)).get(`/api/v1/items/${item.id}`);
    expect(allowed(asLead.body)).not.toContain('publish'); // not approved yet
  });
});
