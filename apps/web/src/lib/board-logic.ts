import {
  matchesSearch,
  normalizeQuery,
  STATUSES,
  type ItemDto,
  type Role,
  type Status,
  type UserDto,
} from '@upview/shared';

export type SortKey = 'updatedAt' | 'createdAt' | 'title';
export type Filters = {
  view: 'board' | 'table';
  status: Status | 'all';
  author: number | 'all';
  mine: boolean;
  q: string;
  sort: SortKey;
  order: 'asc' | 'desc';
};

export const DEFAULT_FILTERS: Filters = {
  view: 'board',
  status: 'all',
  author: 'all',
  mine: false,
  q: '',
  sort: 'updatedAt',
  order: 'desc',
};

/** Board columns, in order. Published is the only paged one. */
export const COLUMN_STATUSES = [
  'draft',
  'in_review',
  'partially_approved',
  'changes_requested',
  'approved',
  'published',
] as const satisfies readonly Status[];
export type ColumnStatus = (typeof COLUMN_STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  draft: 'Draft',
  in_review: 'In Review',
  partially_approved: 'Partially Approved',
  changes_requested: 'Changes Requested',
  approved: 'Approved',
  published: 'Published',
  deleted: 'Deleted',
};

const SORTS: readonly SortKey[] = ['updatedAt', 'createdAt', 'title'];

export function filtersFromSearchParams(sp: URLSearchParams): Filters {
  const status = sp.get('status');
  const author = Number(sp.get('author'));
  const sort = sp.get('sort');
  return {
    view: sp.get('view') === 'table' ? 'table' : 'board',
    status: STATUSES.includes(status as Status) ? (status as Status) : 'all',
    author: Number.isInteger(author) && author > 0 ? author : 'all',
    mine: sp.get('mine') === '1',
    q: sp.get('q') ?? '',
    sort: SORTS.includes(sort as SortKey) ? (sort as SortKey) : 'updatedAt',
    order: sp.get('order') === 'asc' ? 'asc' : 'desc',
  };
}

/** Defaults are omitted so URLs stay short and shareable. */
export function filtersToSearchParams(f: Filters): URLSearchParams {
  const sp = new URLSearchParams();
  if (f.view !== DEFAULT_FILTERS.view) sp.set('view', f.view);
  if (f.status !== 'all') sp.set('status', f.status);
  if (f.author !== 'all') sp.set('author', String(f.author));
  if (f.mine) sp.set('mine', '1');
  if (f.q) sp.set('q', f.q);
  if (f.sort !== DEFAULT_FILTERS.sort) sp.set('sort', f.sort);
  if (f.order !== DEFAULT_FILTERS.order) sp.set('order', f.order);
  return sp;
}

/** Union of the active list, the loaded Published pages and server search hits; the higher version wins. */
export function mergeLoaded(
  active: ItemDto[],
  publishedPages: ItemDto[],
  searchHits: ItemDto[],
): ItemDto[] {
  const byId = new Map<number, ItemDto>();
  for (const i of [...active, ...publishedPages, ...searchHits]) {
    const prev = byId.get(i.id);
    if (!prev || i.version >= prev.version) byId.set(i.id, i);
  }
  return [...byId.values()];
}

export function applyFilters(items: ItemDto[], f: Filters, me: UserDto): ItemDto[] {
  const nq = normalizeQuery(f.q);
  const out = items.filter((i) => {
    if (f.status !== 'all' && i.status !== f.status) return false;
    if (f.author !== 'all' && i.author.id !== f.author) return false;
    if (f.mine && (me.role === 'creator' ? i.author.id !== me.id : i.reviewer?.id !== me.id))
      return false;
    return !nq || matchesSearch(i, nq);
  });
  const dir = f.order === 'asc' ? 1 : -1;
  return out.sort((a, b) => {
    const c =
      f.sort === 'title' ? a.title.localeCompare(b.title) : a[f.sort].localeCompare(b[f.sort]);
    return (c || a.id - b.id) * dir;
  });
}

export function groupByStatus(items: ItemDto[], role: Role): Record<string, ItemDto[]> {
  const groups: Record<string, ItemDto[]> = {};
  for (const s of COLUMN_STATUSES) if (s !== 'draft' || role === 'creator') groups[s] = [];
  for (const i of items) groups[i.status]?.push(i);
  return groups;
}
