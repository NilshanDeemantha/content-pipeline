'use client';
import { styled } from '@mui/material/styles';
import type { ItemDto, Role } from '@upview/shared';
import { COLUMN_STATUSES, type ColumnStatus } from '@/lib/board-logic';
import { BoardColumn, type ColumnProps } from './BoardColumn';

const Grid = styled('div')({ display: 'grid', gap: 12, alignItems: 'start' });

const EMPTY: Record<ColumnStatus, string> = {
  draft: 'No drafts yet. Create a campaign to start one.',
  in_review: 'Nothing waiting for review.',
  partially_approved: 'No campaigns have a first approval yet.',
  changes_requested: 'No campaigns need changes.',
  approved: 'Nothing is ready to publish.',
  published: 'Nothing published yet.',
};

export type BoardProps = {
  role: Role;
  groups: Record<string, ItemDto[]>;
  statusFilter: ColumnStatus | 'all';
  counts: Partial<Record<ColumnStatus, number>>;
  collapsed: Record<string, boolean>;
  onToggle: (col: string) => void;
  onOpen: (id: number) => void;
  published: Pick<ColumnProps, 'more' | 'note'>;
};

export function Board({
  role,
  groups,
  statusFilter,
  counts,
  collapsed,
  onToggle,
  onOpen,
  published,
}: BoardProps) {
  const cols = COLUMN_STATUSES.filter(
    (s) => (s !== 'draft' || role === 'creator') && (statusFilter === 'all' || statusFilter === s),
  );
  return (
    <div style={{ overflowX: 'auto', paddingBottom: 6 }}>
      <Grid
        style={{
          gridTemplateColumns: cols
            .map((s) => (collapsed[s] ? '48px' : 'minmax(250px,1fr)'))
            .join(' '),
        }}
      >
        {cols.map((s) => (
          <BoardColumn
            key={s}
            status={s}
            items={groups[s] ?? []}
            count={counts[s] ?? groups[s]?.length ?? 0}
            collapsed={!!collapsed[s]}
            onToggle={() => onToggle(s)}
            onOpen={onOpen}
            emptyText={EMPTY[s]}
            {...(s === 'published' ? published : {})}
          />
        ))}
      </Grid>
    </div>
  );
}
