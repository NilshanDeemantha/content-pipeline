'use client';
import { styled } from '@mui/material/styles';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { ItemDto } from '@upview/shared';
import type { Filters, SortKey } from '@/lib/board-logic';
import { relativeTime } from '@/lib/format';
import { Avatar, IdChip, Mono, StatusPill } from './ui';

const Wrap = styled('div')(({ theme }) => ({
  background: (theme.vars ?? theme).palette.background.paper,
  border: `1px solid ${(theme.vars ?? theme).palette.divider}`,
  borderRadius: 12,
  overflowX: 'auto',
}));
const Table = styled('table')(({ theme }) => ({
  width: '100%',
  borderCollapse: 'collapse',
  minWidth: 960,
  '& th': {
    textAlign: 'left',
    fontSize: 11,
    letterSpacing: '.06em',
    textTransform: 'uppercase',
    color: (theme.vars ?? theme).palette.text.secondary,
    fontWeight: 600,
    padding: '10px 14px',
    borderBottom: `1px solid ${(theme.vars ?? theme).palette.divider}`,
    background: (theme.vars ?? theme).palette.action.hover,
  },
  '& td': {
    padding: '12px 14px',
    borderBottom: `1px solid ${(theme.vars ?? theme).palette.divider}`,
    verticalAlign: 'middle',
  },
  '& tbody tr:hover td': { background: (theme.vars ?? theme).palette.action.hover },
}));
const SortBtn = styled('button')({
  all: 'unset',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  minHeight: 24,
  '&:focus-visible': { outline: '2px solid #4F46E5', outlineOffset: 2 },
});
const TitleBtn = styled('button')({
  all: 'unset',
  cursor: 'pointer',
  fontWeight: 600,
  '&:hover': { color: '#4F46E5' },
  '&:focus-visible': { outline: '2px solid #4F46E5', outlineOffset: 2 },
});

export type TableProps = {
  items: ItemDto[];
  filters: Pick<Filters, 'sort' | 'order'>;
  onSort: (key: SortKey) => void;
  onOpen: (id: number) => void;
};

export function ItemTable({ items, filters, onSort, onOpen }: TableProps) {
  const sortable = (key: SortKey, label: string) => (
    <th
      aria-sort={
        filters.sort === key ? (filters.order === 'asc' ? 'ascending' : 'descending') : 'none'
      }
    >
      <SortBtn type="button" onClick={() => onSort(key)}>
        {label}
        {filters.sort === key &&
          (filters.order === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
      </SortBtn>
    </th>
  );
  return (
    <Wrap>
      <Table>
        <thead>
          <tr>
            <th>ID</th>
            {sortable('title', 'Campaign')}
            <th>Status</th>
            <th>Version</th>
            <th>Assigned reviewer</th>
            <th>Reviews</th>
            <th>Author</th>
            {sortable('updatedAt', 'Updated')}
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id}>
              <td>
                <IdChip>{i.code}</IdChip>
              </td>
              <td style={{ maxWidth: 320 }}>
                <TitleBtn type="button" onClick={() => onOpen(i.id)}>
                  {i.title}
                </TitleBtn>
                <div
                  style={{
                    fontSize: 13,
                    opacity: 0.65,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: 300,
                  }}
                >
                  {i.description}
                </div>
              </td>
              <td>
                <StatusPill status={i.status} />
              </td>
              <td>
                <IdChip>v{i.version}</IdChip>
              </td>
              <td>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Avatar name={i.reviewer?.name ?? null} />
                  {i.reviewer?.name ?? 'Not assigned'}
                </span>
              </td>
              <td style={{ fontSize: 13, opacity: 0.75 }}>
                {i.approvals} approved
                {i.changeRequests > 0 ? ` · ${i.changeRequests} changes requested` : ''}
              </td>
              <td>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Avatar name={i.author.name} />
                  {i.author.name}
                </span>
              </td>
              <td>
                <Mono style={{ opacity: 0.7 }}>{relativeTime(i.updatedAt)}</Mono>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Wrap>
  );
}
