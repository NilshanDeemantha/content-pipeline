'use client';
import { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { styled } from '@mui/material/styles';
import { normalizeQuery, type Status } from '@upview/shared';
import { Board } from '@/components/Board';
import { Header } from '@/components/Header';
import { ItemTable } from '@/components/ItemTable';
import { Toolbar } from '@/components/Toolbar';
import {
  applyFilters,
  COLUMN_STATUSES,
  DEFAULT_FILTERS,
  filtersFromSearchParams,
  filtersToSearchParams,
  groupByStatus,
  mergeLoaded,
  type ColumnStatus,
  type Filters,
  type SortKey,
} from '@/lib/board-logic';
import {
  useActiveItems,
  usePublishedPages,
  usePublishedSearch,
  SEARCH_PAGE_SIZE,
} from '@/lib/queries';
import { useCollapsed } from '@/lib/useCollapsed';
import { useDebounced } from '@/lib/useDebounced';
import { useRequireUser } from '@/lib/useRequireUser';
import { ItemDrawer } from '@/components/ItemDrawer';
import { NewCampaignDialog } from '@/components/dialogs/Dialogs';
import { useCreateItem } from '@/lib/mutations';

const Main = styled('main')({
  maxWidth: 1560,
  margin: '0 auto',
  padding: 24,
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
});
const Notice = styled('div')<{ tone?: 'warn' }>(({ theme, tone }) => ({
  border: `1px solid ${tone === 'warn' ? '#FCD34D' : (theme.vars ?? theme).palette.divider}`,
  background:
    tone === 'warn' ? 'rgba(245,158,11,.12)' : (theme.vars ?? theme).palette.background.paper,
  borderRadius: 10,
  padding: '10px 14px',
  fontSize: 13,
}));
const Ghost = styled('button')(({ theme }) => ({
  minHeight: 44,
  padding: '0 16px',
  borderRadius: 8,
  border: `1px solid ${(theme.vars ?? theme).palette.divider}`,
  background: (theme.vars ?? theme).palette.background.paper,
  color: 'inherit',
  font: 'inherit',
  fontWeight: 600,
  cursor: 'pointer',
}));

function BoardInner() {
  const me = useRequireUser();
  const router = useRouter();
  const sp = useSearchParams();
  const filters = useMemo(() => filtersFromSearchParams(new URLSearchParams(sp.toString())), [sp]);
  const [qInput, setQInput] = useState(filters.q);
  const nq = normalizeQuery(useDebounced(qInput, 300));

  const active = useActiveItems();
  const published = usePublishedPages();
  const search = usePublishedSearch(nq);

  if (!me) return null;
  return (
    <BoardBody
      me={me}
      filters={filters}
      qInput={qInput}
      setQInput={setQInput}
      nq={nq}
      active={active}
      published={published}
      search={search}
      setFilters={(next) => {
        const q = filtersToSearchParams(next).toString();
        router.replace(q ? `/board?${q}` : '/board', { scroll: false });
      }}
    />
  );
}

type BodyProps = {
  me: NonNullable<ReturnType<typeof useRequireUser>>;
  filters: Filters;
  qInput: string;
  setQInput: (q: string) => void;
  nq: string;
  active: ReturnType<typeof useActiveItems>;
  published: ReturnType<typeof usePublishedPages>;
  search: ReturnType<typeof usePublishedSearch>;
  setFilters: (f: Filters) => void;
};

function BoardBody({
  me,
  filters,
  qInput,
  setQInput,
  nq,
  active,
  published,
  search,
  setFilters,
}: BodyProps) {
  const router = useRouter();
  const sp = useSearchParams();
  const openId = Number(sp.get('item')) || null;
  const [creating, setCreating] = useState(false);
  const create = useCreateItem();
  const [collapsed, toggle] = useCollapsed(me.id);
  // Typing filters instantly over what is loaded; the URL carries the same text.
  const live: Filters = { ...filters, q: qInput };
  const patch = (p: Partial<Filters>) => setFilters({ ...live, ...p });

  const activeItems = active.data?.data ?? [];
  const pubItems = published.data?.pages.flatMap((p) => p.data) ?? [];
  const hits = nq && search.data ? search.data.data : [];
  const all = useMemo(
    () => mergeLoaded(activeItems, pubItems, hits),
    [activeItems, pubItems, hits],
  );

  const visible = useMemo(() => applyFilters(all, live, me), [all, live, me]);
  const withoutStatus = useMemo(
    () => applyFilters(all, { ...live, status: 'all' }, me),
    [all, live, me],
  );
  const groups = groupByStatus(visible, me.role);

  const publishedTotal = published.data?.pages[0]?.page.total ?? 0;
  const narrowed = live.author !== 'all' || live.mine || !!nq;
  const counts = Object.fromEntries(
    COLUMN_STATUSES.map((s) => [
      s,
      s === 'published' && !narrowed
        ? publishedTotal
        : withoutStatus.filter((i) => i.status === s).length,
    ]),
  ) as Record<ColumnStatus, number>;
  const pillCounts = {
    ...counts,
    all: COLUMN_STATUSES.reduce(
      (n, s) => n + (s !== 'draft' || me.role === 'creator' ? counts[s] : 0),
      0,
    ),
  } as Record<Status | 'all', number>;
  const mineCount = applyFilters(all, { ...DEFAULT_FILTERS, mine: true, q: live.q }, me).length;

  const authors = [...new Map(all.map((i) => [i.author.id, i.author.name])).entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const left = Math.max(0, publishedTotal - pubItems.length);
  const searching = !!nq && search.isFetching;
  const searchFailed = !!nq && search.isError;
  const searchCapped = !!nq && (search.data?.page.total ?? 0) > SEARCH_PAGE_SIZE;

  const closeDrawer = () => {
    const q = filtersToSearchParams(live).toString();
    router.replace(q ? `/board?${q}` : '/board', { scroll: false });
  };
  const onOpen = (id: number) =>
    id > 0 &&
    router.push(
      `/board?${new URLSearchParams([...filtersToSearchParams(live), ['item', String(id)]])}`,
      { scroll: false },
    );
  const onSort = (key: SortKey) =>
    patch({
      sort: key,
      order:
        live.sort === key
          ? live.order === 'asc'
            ? 'desc'
            : 'asc'
          : key === 'title'
            ? 'asc'
            : 'desc',
    });

  const more =
    !nq && published.hasNextPage
      ? {
          label: `Load more published (${left} left)`,
          onClick: () => void published.fetchNextPage(),
          loading: published.isFetchingNextPage,
        }
      : null;
  const note = searching
    ? 'Searching older published…'
    : searchFailed
      ? "Couldn't search older items"
      : searchCapped
        ? `Showing the first ${SEARCH_PAGE_SIZE} matches`
        : null;

  return (
    <>
      <Header user={me} onNewCampaign={() => setCreating(true)} />
      <Main>
        <Toolbar
          filters={live}
          qInput={qInput}
          onQ={(q) => {
            setQInput(q);
            setFilters({ ...live, q });
          }}
          onPatch={patch}
          authors={authors}
          counts={pillCounts}
          role={me.role}
          mineCount={mineCount}
        />
        {active.data?.truncated && (
          <Notice tone="warn" role="status">
            Showing the 500 most recently updated active campaigns. Narrow the filters to find older
            ones.
          </Notice>
        )}
        {(active.isError || published.isError) && (
          <Notice tone="warn" role="alert">
            Couldn’t load campaigns. Check your connection and refresh.
          </Notice>
        )}
        {visible.length === 0 && !active.isPending && !searching ? (
          <div
            style={{
              border: '1px dashed rgba(128,128,128,.5)',
              borderRadius: 12,
              padding: '56px 24px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontWeight: 600, fontSize: 15 }}>No campaigns match these filters</div>
            <div style={{ opacity: 0.7, marginTop: 4 }}>
              Try clearing the search or switching the status filter.
            </div>
            <Ghost
              type="button"
              style={{ marginTop: 16 }}
              onClick={() => {
                setQInput('');
                router.replace('/board');
              }}
            >
              Clear filters
            </Ghost>
          </div>
        ) : live.view === 'board' ? (
          <Board
            role={me.role}
            groups={groups}
            statusFilter={live.status === 'all' ? 'all' : (live.status as ColumnStatus)}
            counts={counts}
            collapsed={collapsed}
            onToggle={toggle}
            onOpen={onOpen}
            published={{ more, note }}
          />
        ) : (
          <>
            <ItemTable items={visible} filters={live} onSort={onSort} onOpen={onOpen} />
            <footer
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '12px 20px',
                justifyContent: 'space-between',
                fontSize: 13,
              }}
            >
              <span aria-live="polite" style={{ fontFamily: 'monospace' }}>
                Showing {visible.length} campaigns
              </span>
              {note && <span role="status">{note}</span>}
              {more && (
                <Ghost type="button" disabled={more.loading} onClick={more.onClick}>
                  {more.label}
                </Ghost>
              )}
            </footer>
          </>
        )}
      </Main>
      {openId && <ItemDrawer id={openId} onClose={closeDrawer} />}
      <NewCampaignDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreate={(v) => create.mutate({ ...v, author: { id: me.id, name: me.name } })}
      />
    </>
  );
}

export default function BoardPage() {
  return (
    <Suspense>
      <BoardInner />
    </Suspense>
  );
}
