import type { ActionName, ItemDto, Status } from '@upview/shared';

/**
 * The status a move will certainly produce, so the card can jump columns at once.
 * approve / change_reviewer are computed by the server (null): the card stays put and shows "Saving…".
 */
export function predictStatus(action: ActionName): Status | null {
  switch (action) {
    case 'submit':
    case 'resubmit':
      return 'in_review';
    case 'request_changes':
      return 'changes_requested';
    case 'withdraw':
      return 'draft';
    case 'publish':
      return 'published';
    case 'delete':
      return 'deleted';
    case 'approve':
    case 'change_reviewer':
      return null;
  }
}

/** Pure: returns a new list with one item patched or removed. */
export function applyOptimistic(
  list: ItemDto[],
  id: number,
  patch: Partial<ItemDto> | 'remove',
): ItemDto[] {
  if (patch === 'remove') return list.filter((i) => i.id !== id);
  return list.map((i) => (i.id === id ? { ...i, ...patch } : i));
}
