'use client';
import { styled } from '@mui/material/styles';
import { Columns3, Lock, Search, Table2, UserRound } from 'lucide-react';
import type { Role, Status } from '@upview/shared';
import { COLUMN_STATUSES, STATUS_LABEL, type Filters } from '@/lib/board-logic';
import { Dot } from './ui';

const Field = styled('input')(({ theme }) => ({
  minHeight: 44,
  border: `1px solid ${(theme.vars ?? theme).palette.divider}`,
  borderRadius: 8,
  background: (theme.vars ?? theme).palette.background.paper,
  color: 'inherit',
  font: 'inherit',
  padding: '0 12px',
}));
const Select = Field.withComponent('select');
const Seg = styled('div')(({ theme }) => ({
  display: 'inline-flex',
  padding: 3,
  gap: 2,
  background: (theme.vars ?? theme).palette.action.hover,
  border: `1px solid ${(theme.vars ?? theme).palette.divider}`,
  borderRadius: 10,
}));
const SegBtn = styled('button', { shouldForwardProp: (p) => p !== 'on' })<{ on: boolean }>(
  ({ theme, on }) => ({
    minHeight: 38,
    padding: '0 14px',
    border: 0,
    borderRadius: 8,
    font: 'inherit',
    fontSize: 13,
    fontWeight: on ? 600 : 500,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    color: (theme.vars ?? theme).palette.text.primary,
    background: on ? (theme.vars ?? theme).palette.background.paper : 'transparent',
    boxShadow: on ? '0 1px 2px rgba(15,23,42,.12)' : 'none',
  }),
);
const PillBtn = styled('button', { shouldForwardProp: (p) => p !== 'on' })<{ on: boolean }>(
  ({ theme, on }) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    padding: '0 14px',
    border: `1px solid ${on ? (theme.vars ?? theme).palette.text.primary : (theme.vars ?? theme).palette.divider}`,
    borderRadius: 999,
    font: 'inherit',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    background: on
      ? (theme.vars ?? theme).palette.text.primary
      : (theme.vars ?? theme).palette.background.paper,
    color: on
      ? (theme.vars ?? theme).palette.background.paper
      : (theme.vars ?? theme).palette.text.primary,
    '& .n': { fontFamily: 'monospace', fontSize: 11, opacity: 0.7 },
  }),
);

export type ToolbarProps = {
  filters: Filters;
  qInput: string;
  onQ: (q: string) => void;
  onPatch: (patch: Partial<Filters>) => void;
  authors: { id: number; name: string }[];
  counts: Record<Status | 'all', number>;
  role: Role;
  mineCount: number;
};

export function Toolbar({
  filters,
  qInput,
  onQ,
  onPatch,
  authors,
  counts,
  role,
  mineCount,
}: ToolbarProps) {
  const statuses = COLUMN_STATUSES.filter((s) => s !== 'draft' || role === 'creator');
  return (
    <section aria-label="Filters" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: 420 }}>
          <Search
            size={16}
            style={{ position: 'absolute', left: 12, top: 14, opacity: 0.55 }}
            aria-hidden="true"
          />
          <label
            htmlFor="q"
            style={{
              position: 'absolute',
              width: 1,
              height: 1,
              overflow: 'hidden',
              clip: 'rect(0 0 0 0)',
            }}
          >
            Search by title or ID
          </label>
          <Field
            id="q"
            type="search"
            style={{ width: '100%', paddingLeft: 36 }}
            placeholder="Search title or ID, e.g. CMP-104"
            value={qInput}
            onChange={(e) => onQ(e.target.value)}
          />
        </div>
        <label
          htmlFor="au"
          style={{
            position: 'absolute',
            width: 1,
            height: 1,
            overflow: 'hidden',
            clip: 'rect(0 0 0 0)',
          }}
        >
          Author
        </label>
        <Select
          id="au"
          value={String(filters.author)}
          onChange={(e) =>
            onPatch({ author: e.target.value === 'all' ? 'all' : Number(e.target.value) })
          }
        >
          <option value="all">All authors</option>
          {authors.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </Select>
        <div style={{ flex: 1 }} />
        <Seg role="group" aria-label="View mode">
          <SegBtn
            type="button"
            on={filters.view === 'board'}
            aria-pressed={filters.view === 'board'}
            onClick={() => onPatch({ view: 'board' })}
          >
            <Columns3 size={16} /> Board
          </SegBtn>
          <SegBtn
            type="button"
            on={filters.view === 'table'}
            aria-pressed={filters.view === 'table'}
            onClick={() => onPatch({ view: 'table' })}
          >
            <Table2 size={16} /> Table
          </SegBtn>
        </Seg>
      </div>
      <div
        role="group"
        aria-label="Filter by status"
        style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}
      >
        <PillBtn
          type="button"
          on={filters.status === 'all'}
          aria-pressed={filters.status === 'all'}
          onClick={() => onPatch({ status: 'all' })}
        >
          All <span className="n">{counts.all}</span>
        </PillBtn>
        {statuses.map((s) => (
          <PillBtn
            key={s}
            type="button"
            on={filters.status === s}
            aria-pressed={filters.status === s}
            onClick={() => onPatch({ status: s })}
          >
            <Dot status={s} /> {STATUS_LABEL[s]} <span className="n">{counts[s]}</span>
          </PillBtn>
        ))}
        <span
          aria-hidden="true"
          style={{
            width: 1,
            alignSelf: 'stretch',
            background: 'rgba(128,128,128,.3)',
            margin: '4px 2px',
          }}
        />
        <PillBtn
          type="button"
          on={filters.mine}
          aria-pressed={filters.mine}
          onClick={() => onPatch({ mine: !filters.mine })}
        >
          <UserRound size={14} /> {role === 'creator' ? 'My campaigns' : 'Assigned to me'}{' '}
          <span className="n">{mineCount}</span>
        </PillBtn>
      </div>
      {role === 'creator' && (
        <div style={{ fontSize: 12, opacity: 0.7, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Lock size={12} /> Drafts are private: you only see your own.
        </div>
      )}
    </section>
  );
}
