import { ACTIONS, type AllowedAction } from '@upview/shared';
import { DomainError } from './decide';
import { checkMove, EDITABLE_FROM, type Actor, type ItemState } from './moves';
import type { ReviewRow } from './reviews';

export function allowedActions(
  item: ItemState,
  actor: Actor,
  reviews: ReviewRow[],
): AllowedAction[] {
  const probe = (action: AllowedAction['action'], fn: () => void): AllowedAction => {
    try {
      fn();
      return { action, allowed: true };
    } catch (e) {
      if (!(e instanceof DomainError)) throw e;
      return { action, allowed: false, reason: e.reason };
    }
  };
  return [
    probe('edit', () => {
      if (actor.id !== item.authorId) throw new DomainError('forbidden', 'NOT_AUTHOR');
      if (!EDITABLE_FROM.includes(item.status))
        throw new DomainError('invalid_transition', 'INVALID_TRANSITION');
    }),
    ...ACTIONS.map((a) => probe(a, () => checkMove(item, actor, a, reviews))),
  ];
}
