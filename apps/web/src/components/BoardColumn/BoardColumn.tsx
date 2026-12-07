'use client';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';
import type { ItemDto } from '@upview/shared';
import { Button } from '@/components/Button';
import { Mono } from '@/components/Code';
import { ItemCard } from '@/components/ItemCard';
import { usePendingIds } from '@/lib/mutations';
import { StatusDot } from '@/components/StatusPill';
import { STATUS_LABEL, type ColumnStatus } from '@/lib/board-logic';
import { Bar, BarLabel, Col, Count, Empty, Head, IconBtn, Note, Title } from './styles';

export type ColumnProps = {
  status: ColumnStatus;
  items: ItemDto[];
  count: number;
  collapsed: boolean;
  onToggle: () => void;
  onOpen: (id: number) => void;
  /** Published only */
  more?: { label: string; onClick: () => void; loading: boolean } | null;
  note?: string | null;
  emptyText: string;
};

export function BoardColumn({
  status,
  items,
  count,
  collapsed,
  onToggle,
  onOpen,
  more,
  note,
  emptyText,
}: ColumnProps) {
  const pending = usePendingIds();
  const label = STATUS_LABEL[status];
  if (collapsed) {
    return (
      <Bar
        variant="unstyled"
        aria-expanded={false}
        aria-label={`Expand ${label} column`}
        title={`Expand ${label} column`}
        onClick={onToggle}
      >
        <ChevronsRight size={16} />
        <StatusDot status={status} />
        <Mono>{count}</Mono>
        <BarLabel>{label}</BarLabel>
      </Bar>
    );
  }
  return (
    <Col aria-label={label}>
      <Head>
        <StatusDot status={status} />
        <Title>{label}</Title>
        <Count title="Total">{count}</Count>
        <IconBtn
          variant="ghost"
          size="sm"
          iconOnly
          aria-expanded={true}
          aria-label={`Collapse ${label} column`}
          title={`Collapse ${label} column`}
          onClick={onToggle}
        >
          <ChevronsLeft size={16} />
        </IconBtn>
      </Head>
      {items.length === 0 && <Empty>{emptyText}</Empty>}
      {items.map((i) => (
        <ItemCard key={i.id} item={i} onOpen={onOpen} saving={i.id < 0 || pending.has(i.id)} />
      ))}
      {more && (
        <Button variant="dashed" disabled={more.loading} onClick={more.onClick}>
          {more.label}
        </Button>
      )}
      {note && <Note role="status">{note}</Note>}
    </Col>
  );
}
