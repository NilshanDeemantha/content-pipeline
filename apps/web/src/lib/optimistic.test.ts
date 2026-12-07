import { describe, expect, it } from 'vitest';
import { ACTIONS, type ActionName, type ItemDto } from '@upview/shared';
import { applyOptimistic, predictStatus } from './optimistic';

const item = (id: number, over: Partial<ItemDto> = {}): ItemDto => ({
  id,
  code: `CMP-${id}`,
  title: `Campaign ${id}`,
  description: '',
  assetUrl: 'https://x.test/a.png',
  assetUrls: ['https://x.test/a.png'],
  status: 'in_review',
  version: 3,
  revision: 1,
  author: { id: 1, name: 'Samira' },
  reviewer: { id: 3, name: 'Alex' },
  approvals: 0,
  changeRequests: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  allowedActions: [],
  ...over,
});

describe('predictStatus', () => {
  it.each<[ActionName, string | null]>([
    ['submit', 'in_review'],
    ['request_changes', 'changes_requested'],
    ['resubmit', 'in_review'],
    ['withdraw', 'draft'],
    ['publish', 'published'],
    ['delete', 'deleted'],
    ['approve', null],
    ['change_reviewer', null],
  ])('%s → %s', (action, want) => {
    expect(predictStatus(action)).toBe(want);
  });
  it('covers every action', () => {
    for (const a of ACTIONS) expect(predictStatus(a)).toBeDefined();
  });
});

describe('applyOptimistic', () => {
  const list = [item(1), item(2)];
  it('patches one item and leaves the original list untouched', () => {
    const next = applyOptimistic(list, 1, { status: 'approved' });
    expect(next[0]?.status).toBe('approved');
    expect(next[1]).toBe(list[1]);
    expect(list[0]?.status).toBe('in_review');
  });
  it('removes an item', () => {
    expect(applyOptimistic(list, 2, 'remove').map((i) => i.id)).toEqual([1]);
  });
  it('restoring the snapshot after an error gives the original data back unchanged', () => {
    const snapshot = list;
    applyOptimistic(snapshot, 1, { status: 'published' });
    expect(snapshot).toEqual([item(1), item(2)]);
  });
});
