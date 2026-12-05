'use client';
import { styled } from '@mui/material/styles';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';
import type { ItemDto } from '@upview/shared';
import { STATUS_LABEL, type ColumnStatus } from '@/lib/board-logic';
import { ItemCard } from './ItemCard';
import { Dot, Mono } from './ui';

const Col = styled('section')(({ theme }) => ({
  background: (theme.vars ?? theme).palette.action.hover,
  border: `1px solid ${(theme.vars ?? theme).palette.divider}`,
  borderRadius: 12,
  padding: 12,
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  minWidth: 0,
}));
const Count = styled(Mono)(({ theme }) => ({
  marginLeft: 'auto',
  background: (theme.vars ?? theme).palette.background.paper,
  border: `1px solid ${(theme.vars ?? theme).palette.divider}`,
  borderRadius: 999,
  padding: '0 8px',
}));
const IconBtn = styled('button')(({ theme }) => ({
  all: 'unset',
  boxSizing: 'border-box',
  width: 32,
  height: 32,
  margin: '-4px -4px -4px 0',
  borderRadius: 6,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  color: (theme.vars ?? theme).palette.text.secondary,
  '&:focus-visible': { outline: '2px solid #4F46E5' },
}));
const Bar = styled('button')(({ theme }) => ({
  all: 'unset',
  boxSizing: 'border-box',
  cursor: 'pointer',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 10,
  width: '100%',
  alignSelf: 'stretch',
  minHeight: 320,
  padding: '14px 0',
  background: (theme.vars ?? theme).palette.action.hover,
  border: `1px solid ${(theme.vars ?? theme).palette.divider}`,
  borderRadius: 12,
  '&:focus-visible': { outline: '2px solid #4F46E5' },
}));
const More = styled('button')(({ theme }) => ({
  all: 'unset',
  boxSizing: 'border-box',
  cursor: 'pointer',
  textAlign: 'center',
  fontWeight: 600,
  fontSize: 13,
  color: '#4F46E5',
  padding: 10,
  minHeight: 44,
  borderRadius: 8,
  border: `1px dashed ${(theme.vars ?? theme).palette.divider}`,
  '&:focus-visible': { outline: '2px solid #4F46E5' },
  '&:disabled': { opacity: 0.6, cursor: 'progress' },
}));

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
  const label = STATUS_LABEL[status];
  if (collapsed) {
    return (
      <Bar
        type="button"
        aria-expanded={false}
        aria-label={`Expand ${label} column`}
        title={`Expand ${label} column`}
        onClick={onToggle}
      >
        <ChevronsRight size={16} />
        <Dot status={status} />
        <Mono>{count}</Mono>
        <span
          style={{
            writingMode: 'vertical-rl',
            fontSize: 12,
            letterSpacing: '.08em',
            fontWeight: 700,
            whiteSpace: 'nowrap',
            marginTop: 4,
          }}
        >
          {label}
        </span>
      </Bar>
    );
  }
  return (
    <Col aria-label={label}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '2px 4px' }}>
        <Dot status={status} />
        <h2
          style={{
            margin: 0,
            fontSize: 11.5,
            letterSpacing: '.05em',
            fontWeight: 700,
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {label}
        </h2>
        <Count title="Total">{count}</Count>
        <IconBtn
          type="button"
          aria-expanded={true}
          aria-label={`Collapse ${label} column`}
          title={`Collapse ${label} column`}
          onClick={onToggle}
        >
          <ChevronsLeft size={16} />
        </IconBtn>
      </div>
      {items.length === 0 && (
        <div
          style={{
            border: '1px dashed rgba(128,128,128,.4)',
            borderRadius: 10,
            padding: '20px 12px',
            textAlign: 'center',
            fontSize: 13,
            opacity: 0.7,
          }}
        >
          {emptyText}
        </div>
      )}
      {items.map((i) => (
        <ItemCard key={i.id} item={i} onOpen={onOpen} />
      ))}
      {more && (
        <More type="button" disabled={more.loading} onClick={more.onClick}>
          {more.label}
        </More>
      )}
      {note && (
        <div role="status" style={{ textAlign: 'center', fontSize: 12, opacity: 0.75 }}>
          {note}
        </div>
      )}
    </Col>
  );
}
