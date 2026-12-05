import type { ActionBody, Role, Status, Verdict } from '@upview/shared';
import { checkMove, DomainError, MOVES, type Actor, type ItemState } from './moves';
import { computeReviewStatus, latestVerdicts, type ReviewRow } from './reviews';

export { DomainError, type Actor, type ItemState };

export type Decision = {
  to: Status;
  reviewerId: number | null;
  review?: { verdict: Verdict; comment: string | null };
  audit: {
    type: 'transition' | 'review' | 'assign';
    from: Status | null;
    to: Status;
    comment: string | null;
  };
};

const REVIEWER_ROLES: readonly Role[] = ['reviewer', 'lead'];

function validReviewer(r: Actor | null | undefined, item: ItemState): Actor {
  if (!r || !r.active || !REVIEWER_ROLES.includes(r.role) || r.id === item.authorId) {
    throw new DomainError('invalid_reviewer', 'INVALID_TRANSITION');
  }
  return r;
}

/** Pure: next status plus the review/audit rows to write, or a typed DomainError. */
export function decide(i: {
  item: ItemState;
  actor: Actor;
  body: ActionBody;
  reviews: ReviewRow[];
  newReviewer?: Actor | null;
}): Decision {
  const { item, actor, body, reviews } = i;
  checkMove(item, actor, body.action, reviews);
  const from = item.status;
  const transition = (to: Status, comment: string | null = null): Decision => ({
    to,
    reviewerId: item.reviewerId,
    audit: { type: 'transition', from, to, comment },
  });

  switch (body.action) {
    case 'submit': {
      const r = validReviewer(i.newReviewer, item);
      return { ...transition('in_review'), reviewerId: r.id };
    }
    case 'approve': {
      const comment = body.comment || null;
      const latest = latestVerdicts([
        ...reviews,
        { reviewerId: actor.id, verdict: 'approve', createdAt: new Date(8.64e15) },
      ]);
      const to =
        item.reviewerId === null
          ? 'in_review'
          : computeReviewStatus(item.reviewerId, latest).status;
      return {
        ...transition(to, comment),
        review: { verdict: 'approve', comment },
        audit: { type: 'review', from, to, comment },
      };
    }
    case 'request_changes':
      return {
        ...transition('changes_requested', body.comment),
        review: { verdict: 'request_changes', comment: body.comment },
        audit: { type: 'review', from, to: 'changes_requested', comment: body.comment },
      };
    case 'resubmit':
      return transition('in_review');
    case 'withdraw':
      return transition('draft', 'Withdrawn by author');
    case 'change_reviewer': {
      const r = validReviewer(i.newReviewer, item);
      if (r.id === item.reviewerId) throw new DomainError('invalid_reviewer', 'INVALID_TRANSITION');
      const to = computeReviewStatus(r.id, latestVerdicts(reviews)).status;
      // A changes_requested item stays there until the author resubmits (matches Main.dc.html apply()).
      const next: Status = item.status === 'changes_requested' ? 'changes_requested' : to;
      return {
        to: next,
        reviewerId: r.id,
        audit: { type: 'assign', from, to: next, comment: null },
      };
    }
    case 'publish':
      return transition(MOVES.publish.to as Status);
    case 'delete':
      return transition('deleted');
  }
}
