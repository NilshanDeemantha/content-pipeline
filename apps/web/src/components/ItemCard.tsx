'use client';
import { styled } from '@mui/material/styles';
import { Check } from 'lucide-react';
import type { ItemDto } from '@upview/shared';
import { relativeTime } from '@/lib/format';
import { Avatar, IdChip, Mono } from './ui';

const Card = styled('article')(({ theme }) => ({
  position: 'relative',
  background: (theme.vars ?? theme).palette.background.paper,
  border: `1px solid ${(theme.vars ?? theme).palette.divider}`,
  borderRadius: 10,
  padding: 14,
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  '&:hover': { boxShadow: '0 6px 16px rgba(15,23,42,.08)', transform: 'translateY(-1px)' },
}));

// The whole card is clickable through the title button's ::after overlay, so keyboard users get one tab stop per card.
const Open = styled('button')({
  all: 'unset',
  cursor: 'pointer',
  fontWeight: 600,
  lineHeight: 1.35,
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
  '&::after': { content: '""', position: 'absolute', inset: 0, borderRadius: 10 },
  '&:focus-visible::after': { outline: '2px solid #4F46E5', outlineOffset: 2 },
});

export function ItemCard({ item, onOpen }: { item: ItemDto; onOpen: (id: number) => void }) {
  return (
    <Card>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <IdChip>{item.code}</IdChip>
        <IdChip>v{item.version}</IdChip>
      </div>
      <h3 style={{ margin: 0, fontSize: 14 }}>
        <Open type="button" onClick={() => onOpen(item.id)}>
          {item.title}
        </Open>
      </h3>
      <p
        style={{
          margin: 0,
          fontSize: 13,
          opacity: 0.65,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {item.description}
      </p>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 12,
          borderTop: '1px solid rgba(128,128,128,.2)',
          paddingTop: 10,
        }}
      >
        <Avatar name={item.author.name} />
        <span style={{ fontWeight: 500 }}>{item.author.name}</span>
        <Mono style={{ opacity: 0.65 }}>{relativeTime(item.updatedAt)}</Mono>
        <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          {item.approvals > 0 && (
            <span
              style={{ display: 'inline-flex', alignItems: 'center', gap: 2, opacity: 0.75 }}
              aria-label={`${item.approvals} approvals`}
            >
              <Check size={14} />
              {item.approvals}
            </span>
          )}
          <Avatar
            name={item.reviewer?.name ?? null}
            size={20}
            title={
              item.reviewer ? `Assigned reviewer: ${item.reviewer.name}` : 'No reviewer assigned'
            }
          />
        </span>
      </div>
    </Card>
  );
}
