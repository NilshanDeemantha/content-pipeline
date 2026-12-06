import { styled } from '@mui/material/styles';
import { Mono } from '@/components/Code';
import { app } from '@/theme';

export const Col = styled('section')(({ theme }) => ({
  background: app(theme).column,
  border: `1px solid ${app(theme).border}`,
  borderRadius: 12,
  padding: 12,
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  minWidth: 0,
}));

export const Head = styled('div')({ display: 'flex', alignItems: 'center', gap: 8, padding: '2px 4px' });

export const Title = styled('h2')({
  margin: 0,
  fontSize: 11.5,
  letterSpacing: '.05em',
  fontWeight: 700,
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
});

export const Count = styled(Mono)(({ theme }) => ({
  marginLeft: 'auto',
  background: app(theme).surface,
  border: `1px solid ${app(theme).border}`,
  borderRadius: 999,
  padding: '0 8px',
}));

export const IconBtn = styled('button')(({ theme }) => ({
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
  color: app(theme).muted,
  '&:hover': { background: app(theme).surface },
  '&:focus-visible': { outline: `2px solid ${app(theme).focus}` },
}));

/** A collapsed column: a narrow vertical bar that expands on click. */
export const Bar = styled('button')(({ theme }) => ({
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
  background: app(theme).column,
  border: `1px solid ${app(theme).border}`,
  borderRadius: 12,
  '&:hover': { borderColor: app(theme).borderStrong },
  '&:focus-visible': { outline: `2px solid ${app(theme).focus}` },
}));

export const BarLabel = styled('span')({
  writingMode: 'vertical-rl',
  fontSize: 12,
  letterSpacing: '.08em',
  fontWeight: 700,
  whiteSpace: 'nowrap',
  marginTop: 4,
});

export const Empty = styled('div')(({ theme }) => ({
  border: `1px dashed ${app(theme).borderStrong}`,
  borderRadius: 10,
  padding: '20px 12px',
  textAlign: 'center',
  fontSize: 13,
  color: app(theme).muted,
}));

export const More = styled('button')(({ theme }) => ({
  all: 'unset',
  boxSizing: 'border-box',
  cursor: 'pointer',
  textAlign: 'center',
  fontWeight: 600,
  fontSize: 13,
  color: app(theme).primaryText,
  padding: 10,
  minHeight: 44,
  borderRadius: 8,
  border: `1px dashed ${app(theme).borderStrong}`,
  '&:hover': { background: app(theme).surface },
  '&:focus-visible': { outline: `2px solid ${app(theme).focus}` },
  '&:disabled': { opacity: 0.6, cursor: 'progress' },
}));

export const Note = styled('div')(({ theme }) => ({
  textAlign: 'center',
  fontSize: 12,
  color: app(theme).muted,
}));
