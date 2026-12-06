'use client';
import { Columns3, Lock, Table2, UserRound } from 'lucide-react';
import type { Role, Status } from '@upview/shared';
import { Button } from '@/components/Button';
import { SrOnlyLabel } from '@/components/Code';
import { StatusDot } from '@/components/StatusPill';
import { COLUMN_STATUSES, STATUS_LABEL, type Filters } from '@/lib/board-logic';
import {
  Divider,
  PillCount,
  Pills,
  PrivacyNote,
  Root,
  Row,
  SearchBox,
  SearchIcon,
  SearchInput,
  Seg,
  Select,
  Spacer,
} from './styles';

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
    <Root aria-label="Filters">
      <Row>
        <SearchBox>
          <SearchIcon size={16} aria-hidden="true" />
          <SrOnlyLabel htmlFor="q">Search by title or ID</SrOnlyLabel>
          <SearchInput
            id="q"
            type="search"
            placeholder="Search title or ID, e.g. CMP-104"
            value={qInput}
            onChange={(e) => onQ(e.target.value)}
          />
        </SearchBox>
        <SrOnlyLabel htmlFor="au">Author</SrOnlyLabel>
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
        <Spacer />
        <Seg role="group" aria-label="View mode">
          <Button
            variant="segment"
            selected={filters.view === 'board'}
            aria-pressed={filters.view === 'board'}
            onClick={() => onPatch({ view: 'board' })}
          >
            <Columns3 size={16} /> Board
          </Button>
          <Button
            variant="segment"
            selected={filters.view === 'table'}
            aria-pressed={filters.view === 'table'}
            onClick={() => onPatch({ view: 'table' })}
          >
            <Table2 size={16} /> Table
          </Button>
        </Seg>
      </Row>
      <Pills role="group" aria-label="Filter by status">
        <Button
          variant="pill"
          selected={filters.status === 'all'}
          aria-pressed={filters.status === 'all'}
          onClick={() => onPatch({ status: 'all' })}
        >
          All <PillCount>{counts.all}</PillCount>
        </Button>
        {statuses.map((s) => (
          <Button
            key={s}
            variant="pill"
            selected={filters.status === s}
            aria-pressed={filters.status === s}
            onClick={() => onPatch({ status: s })}
          >
            <StatusDot status={s} /> {STATUS_LABEL[s]} <PillCount>{counts[s]}</PillCount>
          </Button>
        ))}
        <Divider aria-hidden="true" />
        <Button
          variant="pill"
          selected={filters.mine}
          aria-pressed={filters.mine}
          onClick={() => onPatch({ mine: !filters.mine })}
        >
          <UserRound size={14} /> {role === 'creator' ? 'My campaigns' : 'Assigned to me'}{' '}
          <PillCount>{mineCount}</PillCount>
        </Button>
      </Pills>
      {role === 'creator' && (
        <PrivacyNote>
          <Lock size={12} /> Drafts are private: you only see your own.
        </PrivacyNote>
      )}
    </Root>
  );
}
