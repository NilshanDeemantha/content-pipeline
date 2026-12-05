import { describe, expect, it } from 'vitest';
import { ACTIONS, STATUSES, type ActionBody, type ActionName, type Status } from '@upview/shared';
import { allowedActions } from './allowed';
import { decide, DomainError } from './decide';
import type { Actor, ItemState } from './decide';
import type { ReviewRow } from './reviews';

const ids = { author: 1, otherCreator: 2, reviewer: 3, otherReviewer: 4, lead: 5, inactive: 6 };
const actors: Record<string, Actor> = {
  author: { id: 1, role: 'creator', active: true },
  otherCreator: { id: 2, role: 'creator', active: true },
  reviewer: { id: 3, role: 'reviewer', active: true },
  otherReviewer: { id: 4, role: 'reviewer', active: true },
  lead: { id: 5, role: 'lead', active: true },
};
const inactiveReviewer: Actor = { id: 6, role: 'reviewer', active: false };

const approve = (reviewerId: number): ReviewRow => ({
  reviewerId,
  verdict: 'approve',
  createdAt: new Date(2026, 0, 1),
});
const reviewsFor = (status: Status): ReviewRow[] =>
  status === 'approved'
    ? [approve(ids.reviewer)]
    : status === 'partially_approved'
      ? [approve(ids.otherReviewer)]
      : [];
const itemIn = (status: Status, reviewerId: number | null = ids.reviewer): ItemState => ({
  id: 101,
  status,
  authorId: ids.author,
  reviewerId,
  version: 3,
});

const bodyFor = (action: ActionName): ActionBody => {
  switch (action) {
    case 'submit':
    case 'change_reviewer':
      return { action, expectedVersion: 3, reviewerId: ids.otherReviewer };
    case 'request_changes':
      return { action, expectedVersion: 3, comment: 'Fix it' };
    default:
      return { action, expectedVersion: 3 };
  }
};

function run(status: Status, action: ActionName, who: string, body = bodyFor(action)) {
  const item = itemIn(status);
  const newReviewer =
    'reviewerId' in body
      ? (Object.values(actors).find((a) => a.id === body.reviewerId) ?? null)
      : undefined;
  try {
    return decide({ item, actor: actors[who]!, body, reviews: reviewsFor(status), newReviewer }).to;
  } catch (e) {
    if (!(e instanceof DomainError)) throw e;
    return e.kind === 'forbidden'
      ? `403:${e.reason}`
      : e.kind === 'invalid_reviewer'
        ? '422:INVALID_REVIEWER'
        : '422';
  }
}

describe('decide: explicit cases', () => {
  it.each([
    { from: 'draft', action: 'submit', who: 'author', expect: 'in_review' },
    { from: 'draft', action: 'submit', who: 'reviewer', expect: '403:NOT_AUTHOR' },
    { from: 'draft', action: 'delete', who: 'author', expect: 'deleted' },
    { from: 'draft', action: 'delete', who: 'lead', expect: '403:NOT_AUTHOR' },
    { from: 'draft', action: 'approve', who: 'reviewer', expect: '422' },
    { from: 'in_review', action: 'submit', who: 'author', expect: '422' },
    { from: 'in_review', action: 'approve', who: 'reviewer', expect: 'approved' },
    { from: 'in_review', action: 'approve', who: 'otherReviewer', expect: 'partially_approved' },
    { from: 'in_review', action: 'approve', who: 'lead', expect: 'partially_approved' },
    { from: 'in_review', action: 'approve', who: 'author', expect: '403:SELF_REVIEW' },
    { from: 'in_review', action: 'approve', who: 'otherCreator', expect: '403:NOT_REVIEWER' },
    {
      from: 'in_review',
      action: 'request_changes',
      who: 'otherReviewer',
      expect: 'changes_requested',
    },
    { from: 'in_review', action: 'withdraw', who: 'author', expect: 'draft' },
    { from: 'in_review', action: 'withdraw', who: 'reviewer', expect: '403:NOT_AUTHOR' },
    { from: 'partially_approved', action: 'approve', who: 'reviewer', expect: 'approved' },
    { from: 'partially_approved', action: 'withdraw', who: 'author', expect: 'draft' },
    { from: 'partially_approved', action: 'change_reviewer', who: 'author', expect: 'approved' },
    { from: 'changes_requested', action: 'resubmit', who: 'author', expect: 'in_review' },
    { from: 'changes_requested', action: 'resubmit', who: 'reviewer', expect: '403:NOT_AUTHOR' },
    {
      from: 'changes_requested',
      action: 'change_reviewer',
      who: 'author',
      expect: 'changes_requested',
    },
    { from: 'approved', action: 'publish', who: 'lead', expect: 'published' },
    { from: 'approved', action: 'publish', who: 'author', expect: '403:NOT_LEAD' },
    { from: 'approved', action: 'publish', who: 'reviewer', expect: '403:NOT_LEAD' },
    { from: 'approved', action: 'withdraw', who: 'author', expect: '422' },
    {
      from: 'approved',
      action: 'request_changes',
      who: 'otherReviewer',
      expect: 'changes_requested',
    },
    { from: 'approved', action: 'change_reviewer', who: 'author', expect: 'partially_approved' },
    { from: 'in_review', action: 'publish', who: 'lead', expect: '422' },
  ] as const)('$from + $action by $who → $expect', ({ from, action, who, expect: want }) => {
    expect(run(from, action, who)).toBe(want);
  });

  it('refuses publish when the approval is not backed by the reviews', () => {
    const item = itemIn('approved');
    expect(() =>
      decide({ item, actor: actors.lead!, body: bodyFor('publish'), reviews: [] }),
    ).toThrowError(DomainError);
  });
});

describe('decide: every action × status', () => {
  const FROM: Record<ActionName, readonly Status[]> = {
    submit: ['draft'],
    approve: ['in_review', 'partially_approved', 'approved'],
    request_changes: ['in_review', 'partially_approved', 'approved'],
    resubmit: ['changes_requested'],
    withdraw: ['in_review', 'partially_approved'],
    change_reviewer: ['in_review', 'partially_approved', 'changes_requested', 'approved'],
    publish: ['approved'],
    delete: ['draft'],
  };
  const PERMITTED: Record<ActionName, string> = {
    submit: 'author',
    approve: 'otherReviewer',
    request_changes: 'otherReviewer',
    resubmit: 'author',
    withdraw: 'author',
    change_reviewer: 'author',
    publish: 'lead',
    delete: 'author',
  };
  const pairs = ACTIONS.flatMap((action) => STATUSES.map((status) => ({ action, status })));

  it.each(pairs.filter(({ action, status }) => !FROM[action].includes(status)))(
    '$action from $status is 422 for the permitted actor',
    ({ action, status }) => {
      expect(run(status, action, PERMITTED[action])).toBe('422');
    },
  );

  it.each(pairs.filter(({ action, status }) => FROM[action].includes(status)))(
    '$action from $status succeeds for the permitted actor',
    ({ action, status }) => {
      expect(run(status, action, PERMITTED[action])).not.toMatch(/^(403|422)/);
    },
  );

  it.each(ACTIONS)('published and deleted are final for %s', (action) => {
    for (const status of ['published', 'deleted'] as const) {
      for (const who of Object.keys(actors)) expect(run(status, action, who)).toMatch(/^(403|422)/);
    }
  });
});

describe('decide: reviewer validity', () => {
  const submit = (reviewerId: number): ActionBody => ({
    action: 'submit',
    expectedVersion: 3,
    reviewerId,
  });
  const change = (reviewerId: number): ActionBody => ({
    action: 'change_reviewer',
    expectedVersion: 3,
    reviewerId,
  });
  const go = (
    status: Status,
    body: ActionBody,
    newReviewer: Actor | null,
    reviewerId: number | null = ids.reviewer,
  ) =>
    decide({
      item: itemIn(status, reviewerId),
      actor: actors.author!,
      body,
      reviews: [],
      newReviewer,
    });
  const kind = (fn: () => unknown) => {
    try {
      fn();
    } catch (e) {
      return e instanceof DomainError ? e.kind : 'other';
    }
    return 'ok';
  };

  it('rejects submitting to the author', () => {
    expect(kind(() => go('draft', submit(ids.author), actors.author!))).toBe('invalid_reviewer');
  });
  it('rejects submitting to an inactive reviewer', () => {
    expect(kind(() => go('draft', submit(6), inactiveReviewer))).toBe('invalid_reviewer');
  });
  it('rejects submitting to an unknown user or a creator', () => {
    expect(kind(() => go('draft', submit(99), null))).toBe('invalid_reviewer');
    expect(kind(() => go('draft', submit(2), actors.otherCreator!))).toBe('invalid_reviewer');
  });
  it('allows the lead as reviewer', () => {
    expect(go('draft', submit(ids.lead), actors.lead!).reviewerId).toBe(ids.lead);
  });
  it('rejects changing to an inactive reviewer', () => {
    expect(kind(() => go('in_review', change(6), inactiveReviewer))).toBe('invalid_reviewer');
  });
  it('rejects changing to the same reviewer', () => {
    expect(kind(() => go('in_review', change(ids.reviewer), actors.reviewer!))).toBe(
      'invalid_reviewer',
    );
  });
  it('allows moving away from a deactivated current reviewer', () => {
    const d = go('in_review', change(ids.otherReviewer), actors.otherReviewer!, 6);
    expect(d.reviewerId).toBe(ids.otherReviewer);
    expect(d.audit.type).toBe('assign');
  });
});

describe('decide: review rows and audit', () => {
  it('approve records a review and an audit entry', () => {
    const d = decide({
      item: itemIn('in_review'),
      actor: actors.reviewer!,
      body: { action: 'approve', expectedVersion: 3, comment: 'ok' },
      reviews: [],
    });
    expect(d.review).toEqual({ verdict: 'approve', comment: 'ok' });
    expect(d.audit).toMatchObject({ type: 'review', from: 'in_review', to: 'approved' });
  });
  it('withdraw keeps the reviewer and says so in the audit', () => {
    const d = decide({
      item: itemIn('in_review'),
      actor: actors.author!,
      body: bodyFor('withdraw'),
      reviews: [],
    });
    expect(d.reviewerId).toBe(ids.reviewer);
    expect(d.audit.comment).toBe('Withdrawn by author');
  });
});

describe('allowedActions', () => {
  const get = (status: Status, who: string) =>
    Object.fromEntries(
      allowedActions(itemIn(status), actors[who]!, reviewsFor(status)).map((a) => [a.action, a]),
    );

  it('offers edit to the author in draft and changes_requested only', () => {
    expect(get('draft', 'author').edit?.allowed).toBe(true);
    expect(get('changes_requested', 'author').edit?.allowed).toBe(true);
    expect(get('approved', 'author').edit).toMatchObject({
      allowed: false,
      reason: 'INVALID_TRANSITION',
    });
    expect(get('draft', 'reviewer').edit).toMatchObject({ allowed: false, reason: 'NOT_AUTHOR' });
  });
  it('lets only the lead publish an approved item', () => {
    expect(get('approved', 'lead').publish?.allowed).toBe(true);
    expect(get('approved', 'author').publish).toMatchObject({ allowed: false, reason: 'NOT_LEAD' });
  });
  it('blocks self review with a reason', () => {
    expect(get('in_review', 'author').approve).toMatchObject({
      allowed: false,
      reason: 'SELF_REVIEW',
    });
  });
});
