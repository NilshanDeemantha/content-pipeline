'use client';
import { styled } from '@mui/material/styles';
import type { Status } from '@upview/shared';
import { STATUS_LABEL } from '@/lib/board-logic';

export const STATUS_DOT: Record<Status, string> = {
  draft: '#94A3B8',
  in_review: '#F59E0B',
  partially_approved: '#14B8A6',
  changes_requested: '#F43F5E',
  approved: '#10B981',
  published: '#6366F1',
  deleted: '#CBD5E1',
};
const STATUS_FG: Record<Status, [string, string]> = {
  draft: ['#334155', '#C5CCD8'],
  in_review: ['#B45309', '#FCD34D'],
  partially_approved: ['#0F766E', '#5EEAD4'],
  changes_requested: ['#BE123C', '#FDA4AF'],
  approved: ['#047857', '#6EE7B7'],
  published: ['#4338CA', '#C7D2FE'],
  deleted: ['#64748B', '#8C96A7'],
};

export const Dot = styled('span', { shouldForwardProp: (p) => p !== 'status' })<{ status: Status }>(
  ({ status }) => ({
    width: 8,
    height: 8,
    borderRadius: '50%',
    flex: 'none',
    display: 'inline-block',
    background: STATUS_DOT[status],
  }),
);

const Pill = styled('span', { shouldForwardProp: (p) => p !== 'status' })<{ status: Status }>(
  ({ theme, status }) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    border: '1px solid',
    borderRadius: 999,
    padding: '1px 8px',
    fontSize: 11,
    fontWeight: 600,
    whiteSpace: 'nowrap',
    background: `color-mix(in srgb, ${STATUS_DOT[status]} 14%, transparent)`,
    borderColor: `color-mix(in srgb, ${STATUS_DOT[status]} 50%, transparent)`,
    color: STATUS_FG[status][0],
    ...theme.applyStyles('dark', { color: STATUS_FG[status][1] }),
  }),
);

export const StatusPill = ({ status }: { status: Status }) => (
  <Pill status={status}>
    <Dot status={status} />
    {STATUS_LABEL[status]}
  </Pill>
);

const AVATAR_COLORS: [string, string][] = [
  ['#E0E7FF', '#3730A3'],
  ['#FCE7F3', '#9D174D'],
  ['#E0F2FE', '#075985'],
  ['#FEF3C7', '#92400E'],
  ['#D1FAE5', '#065F46'],
];
const Circle = styled('span', { shouldForwardProp: (p) => p !== 'size' })<{ size: number }>(
  ({ size }) => ({
    width: size,
    height: size,
    borderRadius: '50%',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: size <= 20 ? 10 : 11,
    fontWeight: 700,
    flex: 'none',
  }),
);

export function Avatar({
  name,
  size = 22,
  title,
}: {
  name: string | null;
  size?: number;
  title?: string;
}) {
  if (!name) {
    return (
      <Circle
        size={size}
        role="img"
        aria-label="Unassigned"
        title="Unassigned"
        style={{ border: '1px dashed currentColor', opacity: 0.5 }}
      >
        ?
      </Circle>
    );
  }
  const [bg, fg] =
    AVATAR_COLORS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATAR_COLORS.length]!;
  return (
    <Circle
      size={size}
      style={{ background: bg, color: fg }}
      role="img"
      aria-label={title ?? name}
      title={title ?? name}
    >
      {name[0]!.toUpperCase()}
    </Circle>
  );
}

export const Mono = styled('span')({
  fontFamily: "'JetBrains Mono', ui-monospace, monospace",
  fontSize: 12,
});
export const IdChip = styled(Mono)(({ theme }) => ({
  border: `1px solid ${(theme.vars ?? theme).palette.divider}`,
  borderRadius: 6,
  padding: '1px 6px',
}));
