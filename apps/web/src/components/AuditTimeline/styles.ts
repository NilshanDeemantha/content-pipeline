import { styled } from '@mui/material/styles';
import { ArrowRight, ChevronDown } from 'lucide-react';
import type { Status } from '@upview/shared';
import { Button } from '@/components/Button';
import { Mono } from '@/components/Code';
import { app } from '@/theme';

export const Toggle = styled(Button)({
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  width: '100%',
  minHeight: 36,
  fontSize: 13,
  fontWeight: 600,
});

export const Chevron = styled(ChevronDown, {
  shouldForwardProp: (p) => p !== 'open',
})<{ open: boolean }>(({ open }) => ({
  flex: 'none',
  transition: 'transform .15s',
  transform: open ? 'none' : 'rotate(-90deg)',
}));

// The vertical rail runs behind the nodes.
export const Timeline = styled('ol')(({ theme }) => ({
  position: 'relative',
  listStyle: 'none',
  padding: 0,
  margin: '12px 0 0',
  display: 'flex',
  flexDirection: 'column',
  gap: 18,
  '&::before': {
    content: '""',
    position: 'absolute',
    left: 9,
    top: 8,
    bottom: 8,
    width: 2,
    background: app(theme).border,
  },
}));

export const Event = styled('li')({ position: 'relative', paddingLeft: 32 });

/** Status-coloured dot for a move; hollow for edits and reviewer changes. */
export const Node = styled('span', {
  shouldForwardProp: (p) => p !== 'status',
})<{ status: Status | null }>(({ theme, status }) => {
  const c = app(theme);
  return {
    position: 'absolute',
    left: 4,
    top: 4,
    width: 12,
    height: 12,
    boxSizing: 'border-box',
    borderRadius: '50%',
    boxShadow: `0 0 0 4px ${c.surface}`,
    ...(status
      ? { background: c.status[status].dot }
      : { background: c.surface, border: `2px solid ${c.borderStrong}` }),
  };
});

export const Line = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  flexWrap: 'wrap',
});

export const Verb = styled('span')(({ theme }) => ({ color: app(theme).muted, fontSize: 13 }));

export const VersionChip = styled(Mono)(({ theme }) => ({
  border: `1px solid ${app(theme).border}`,
  borderRadius: 6,
  padding: '1px 6px',
  background: app(theme).surface,
  color: app(theme).text3,
}));

export const When = styled(Mono.withComponent('time'))(({ theme }) => ({
  color: app(theme).muted,
  marginLeft: 'auto',
}));

export const Move = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  marginTop: 6,
  flexWrap: 'wrap',
});

export const MoveArrow = styled(ArrowRight)(({ theme }) => ({ color: app(theme).muted }));

export const NewPill = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  border: `1px dashed ${app(theme).borderStrong}`,
  borderRadius: 999,
  padding: '1px 8px',
  fontSize: 11,
  fontWeight: 600,
  background: app(theme).surface,
  color: app(theme).muted,
}));

export const Bubble = styled('div')(({ theme }) => ({
  marginTop: 8,
  padding: '8px 12px',
  border: `1px solid ${app(theme).border}`,
  borderRadius: 8,
  background: app(theme).subtle,
  color: app(theme).text2,
  fontSize: 13,
}));
