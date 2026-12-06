import { styled } from '@mui/material/styles';
import { app } from '@/theme';

export const Main = styled('main')({
  maxWidth: 1560,
  margin: '0 auto',
  padding: 24,
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
});

export const Notice = styled('div', { shouldForwardProp: (p) => p !== 'tone' })<{ tone?: 'warn' }>(
  ({ theme, tone }) => ({
    border: `1px solid ${tone === 'warn' ? app(theme).warning.border : app(theme).border}`,
    background: tone === 'warn' ? app(theme).warning.bg : app(theme).surface,
    color: tone === 'warn' ? app(theme).warning.text : undefined,
    borderRadius: 10,
    padding: '10px 14px',
    fontSize: 13,
  }),
);

export const Ghost = styled('button', { shouldForwardProp: (p) => p !== 'spaced' })<{
  spaced?: boolean;
}>(({ theme, spaced }) => ({
  minHeight: 44,
  padding: '0 16px',
  marginTop: spaced ? 16 : 0,
  borderRadius: 8,
  border: `1px solid ${app(theme).border}`,
  background: app(theme).surface,
  color: 'inherit',
  font: 'inherit',
  fontWeight: 600,
  cursor: 'pointer',
  '&:hover': { background: app(theme).subtle, borderColor: app(theme).borderStrong },
  '&:disabled': { opacity: 0.6, cursor: 'progress' },
}));

export const Empty = styled('div')(({ theme }) => ({
  border: `1px dashed ${app(theme).borderStrong}`,
  borderRadius: 12,
  padding: '56px 24px',
  textAlign: 'center',
}));
export const EmptyTitle = styled('div')({ fontWeight: 600, fontSize: 15 });
export const EmptyText = styled('div')(({ theme }) => ({ color: app(theme).muted, marginTop: 4 }));

export const TableFooter = styled('footer')(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '12px 20px',
  justifyContent: 'space-between',
  fontSize: 13,
  color: app(theme).text3,
}));

export const ShowingCount = styled('span')({
  fontFamily: "'JetBrains Mono', ui-monospace, monospace",
});
