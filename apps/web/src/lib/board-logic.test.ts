import { describe, expect, it } from 'vitest';
import type { ItemDto, Status, UserDto } from '@upview/shared';
import {
  applyFilters,
  DEFAULT_FILTERS,
  filtersFromSearchParams,
  filtersToSearchParams,
  groupByStatus,
  mergeLoaded,
  type Filters,
} from './board-logic';

const item = (id: number, over: Partial<ItemDto> = {}): ItemDto => ({
  id,
  code: `CMP-${id}`,
  title: `Campaign ${id}`,
  description: '',
  assetUrl: 'https://x.test/a.png',
  assetUrls: ['https://x.test/a.png'],
  status: 'in_review',
  version: 1,
  revision: 1,
  author: { id: 1, name: 'Samira' },
  reviewer: { id: 3, name: 'Alex' },
  approvals: 0,
  changeRequests: 0,
  createdAt: `2026-01-0${(id % 9) + 1}T00:00:00.000Z`,
  updatedAt: `2026-02-0${(id % 9) + 1}T00:00:00.000Z`,
  allowedActions: [],
  ...over,
});
const user = (id: number, role: UserDto['role']): UserDto => ({
  id,
  name: 'U',
  email: 'u@x.test',
  role,
  mustChangePassword: false,
  status: 'active',
  createdAt: '2026-01-01T00:00:00.000Z',
});

describe('filters <-> URL', () => {
  it('round-trips non-default filters and omits defaults', () => {
    const f: Filters = {
      view: 'table',
      status: 'in_review',
      author: 4,
      mine: true,
      q: 'banner',
      sort: 'title',
      order: 'asc',
    };
    expect(filtersFromSearchParams(filtersToSearchParams(f))).toEqual(f);
    expect(filtersToSearchParams(DEFAULT_FILTERS).toString()).toBe('');
  });
  it('falls back to defaults for unknown values', () => {
    const sp = new URLSearchParams('view=cards&status=nope&author=abc&sort=x&order=up');
    expect(filtersFromSearchParams(sp)).toEqual(DEFAULT_FILTERS);
  });
});

describe('mergeLoaded', () => {
  it('removes duplicates and keeps the newer version', () => {
    const merged = mergeLoaded(
      [item(1, { version: 2, title: 'new' })],
      [item(1, { version: 1, title: 'old' }), item(2)],
      [item(2, { version: 3 }), item(3)],
    );
    expect(merged.map((i) => i.id).sort()).toEqual([1, 2, 3]);
    expect(merged.find((i) => i.id === 1)?.title).toBe('new');
    expect(merged.find((i) => i.id === 2)?.version).toBe(3);
  });
});

describe('applyFilters', () => {
  const items = [
    item(104, { title: 'Black Friday' }),
    item(105, {
      title: 'Spring',
      author: { id: 2, name: 'Daniel' },
      reviewer: { id: 9, name: 'Priya' },
      status: 'approved',
    }),
  ];
  it('finds by code with case, spaces and a leading #', () => {
    expect(
      applyFilters(items, { ...DEFAULT_FILTERS, q: ' #cmp-104' }, user(1, 'creator')).map(
        (i) => i.id,
      ),
    ).toEqual([104]);
  });
  it('filters by status and author', () => {
    expect(
      applyFilters(items, { ...DEFAULT_FILTERS, status: 'approved' }, user(1, 'creator')).map(
        (i) => i.id,
      ),
    ).toEqual([105]);
    expect(
      applyFilters(items, { ...DEFAULT_FILTERS, author: 2 }, user(1, 'creator')).map((i) => i.id),
    ).toEqual([105]);
  });
  it('"mine" means my campaigns for a creator and assigned-to-me for others', () => {
    const f = { ...DEFAULT_FILTERS, mine: true };
    expect(applyFilters(items, f, user(1, 'creator')).map((i) => i.id)).toEqual([104]);
    expect(applyFilters(items, f, user(9, 'reviewer')).map((i) => i.id)).toEqual([105]);
  });
  it('sorts by title ascending', () => {
    expect(
      applyFilters(
        items,
        { ...DEFAULT_FILTERS, sort: 'title', order: 'asc' },
        user(1, 'creator'),
      ).map((i) => i.title),
    ).toEqual(['Black Friday', 'Spring']);
  });
});

describe('groupByStatus', () => {
  const all: ItemDto[] = (['draft', 'in_review', 'published'] as Status[]).map((s, i) =>
    item(i + 1, { status: s }),
  );
  it('has a Draft column only for creators', () => {
    expect(Object.keys(groupByStatus(all, 'reviewer'))).not.toContain('draft');
    expect(groupByStatus(all, 'creator').draft).toHaveLength(1);
    expect(groupByStatus(all, 'reviewer').published).toHaveLength(1);
  });
});
