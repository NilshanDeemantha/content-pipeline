import type { ActionName, ReasonCode, Role, Status } from '@upview/shared';
import { computeReviewStatus, latestVerdicts, type ReviewRow } from './reviews';

export type Actor = { id: number; role: Role; active: boolean };
export type ItemState = {
  id: number;
  status: Status;
  authorId: number;
  reviewerId: number | null;
  version: number;
};

export class DomainError extends Error {
  constructor(
    readonly kind: 'forbidden' | 'invalid_transition' | 'invalid_reviewer',
    readonly reason?: ReasonCode,
  ) {
    super(reason ? `${kind}:${reason}` : kind);
  }
}

type Who = 'author' | 'reviewer_or_lead' | 'lead';

/** The state machine as data: the single source of truth for server, UI buttons and tests. */
export const MOVES: Record<
  ActionName,
  { from: readonly Status[]; to: Status | 'computed'; who: Who }
> = {
  submit: { from: ['draft'], to: 'in_review', who: 'author' },
  approve: {
    from: ['in_review', 'partially_approved', 'approved'],
    to: 'computed',
    who: 'reviewer_or_lead',
  },
  request_changes: {
    from: ['in_review', 'partially_approved', 'approved'],
    to: 'changes_requested',
    who: 'reviewer_or_lead',
  },
  resubmit: { from: ['changes_requested'], to: 'in_review', who: 'author' },
  withdraw: { from: ['in_review', 'partially_approved'], to: 'draft', who: 'author' },
  change_reviewer: {
    from: ['in_review', 'partially_approved', 'changes_requested', 'approved'],
    to: 'computed',
    who: 'author',
  },
  publish: { from: ['approved'], to: 'published', who: 'lead' },
  delete: { from: ['draft'], to: 'deleted', who: 'author' },
};

export const EDITABLE_FROM: readonly Status[] = ['draft', 'changes_requested'];

function checkWho(who: Who, item: ItemState, actor: Actor): void {
  if (who === 'author') {
    if (actor.id !== item.authorId) throw new DomainError('forbidden', 'NOT_AUTHOR');
  } else if (who === 'reviewer_or_lead') {
    if (actor.id === item.authorId) throw new DomainError('forbidden', 'SELF_REVIEW');
    if (actor.role !== 'reviewer' && actor.role !== 'lead')
      throw new DomainError('forbidden', 'NOT_REVIEWER');
  } else if (actor.role !== 'lead') {
    throw new DomainError('forbidden', 'NOT_LEAD');
  }
}

/** Permission first (403), then status (422). Throws DomainError. */
export function checkMove(
  item: ItemState,
  actor: Actor,
  action: ActionName,
  reviews: ReviewRow[],
): void {
  const move = MOVES[action];
  // The move must exist from this status before we ask who is making it: draft → published is
  // always a 422 (the brief's required case), whoever sends it.
  if (!move.from.includes(item.status))
    throw new DomainError('invalid_transition', 'INVALID_TRANSITION');
  checkWho(move.who, item, actor);
  // Re-checked at publish time: an "approved" status must still be backed by the reviews.
  if (action === 'publish') {
    const ok =
      item.reviewerId !== null &&
      computeReviewStatus(item.reviewerId, latestVerdicts(reviews)).status === 'approved';
    if (!ok) throw new DomainError('invalid_transition', 'INVALID_TRANSITION');
  }
}
