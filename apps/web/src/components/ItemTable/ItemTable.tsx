'use client';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { ItemDto } from '@upview/shared';
import { Avatar } from '@/components/Avatar';
import { FaintMono, IdChip } from '@/components/Code';
import { StatusPill } from '@/components/StatusPill';
import { usePendingIds } from '@/lib/mutations';
import type { Filters, SortKey } from '@/lib/board-logic';
import { relativeTime } from '@/lib/format';
import {
  Description,
  Person,
  RowSaving,
  Reviews,
  SortBtn,
  Table,
  TitleBtn,
  TitleCell,
  Wrap,
} from './styles';

export type TableProps = {
  items: ItemDto[];
  filters: Pick<Filters, 'sort' | 'order'>;
  onSort: (key: SortKey) => void;
  onOpen: (id: number) => void;
};

export function ItemTable({ items, filters, onSort, onOpen }: TableProps) {
  const pending = usePendingIds();
  const sortable = (key: SortKey, label: string) => (
    <th
      aria-sort={
        filters.sort === key ? (filters.order === 'asc' ? 'ascending' : 'descending') : 'none'
      }
    >
      <SortBtn variant="unstyled" onClick={() => onSort(key)}>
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
              <TitleCell>
                <TitleBtn variant="unstyled" onClick={() => onOpen(i.id)}>
                  {i.title}
                </TitleBtn>
                <Description>{i.description}</Description>
              </TitleCell>
              <td>
                <StatusPill status={i.status} />
                {(i.id < 0 || pending.has(i.id)) && <RowSaving />}
              </td>
              <td>
                <IdChip>v{i.revision}</IdChip>
              </td>
              <td>
                <Person>
                  <Avatar name={i.reviewer?.name ?? null} />
                  {i.reviewer?.name ?? 'Not assigned'}
                </Person>
              </td>
              <Reviews>
                {i.approvals} approved
                {i.changeRequests > 0 ? ` · ${i.changeRequests} changes requested` : ''}
              </Reviews>
              <td>
                <Person>
                  <Avatar name={i.author.name} />
                  {i.author.name}
                </Person>
              </td>
              <td>
                <FaintMono>{relativeTime(i.updatedAt)}</FaintMono>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Wrap>
  );
}
