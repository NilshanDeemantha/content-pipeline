import { styled } from '@mui/material/styles';
import { app } from '@/theme';

export const Wrap = styled('div')(({ theme }) => ({
  overflowX: 'auto',
  background: app(theme).surface,
  border: `1px solid ${app(theme).border}`,
  borderRadius: 12,
}));

export const Table = styled('table')(({ theme }) => ({
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: 14,
  '& th': {
    textAlign: 'left',
    padding: '10px 12px',
    fontSize: 11,
    letterSpacing: '.06em',
    textTransform: 'uppercase',
    fontWeight: 600,
    color: app(theme).muted,
    background: app(theme).subtle,
  },
  '& td': { padding: '10px 12px' },
}));

export const Row = styled('tr', { shouldForwardProp: (p) => p !== 'inactive' })<{
  inactive: boolean;
}>(({ theme, inactive }) => ({
  borderTop: `1px solid ${app(theme).border}`,
  opacity: inactive ? 0.55 : 1,
}));

export const Person = styled('span')({ display: 'inline-flex', alignItems: 'center', gap: 8 });

export const You = styled('small')(({ theme }) => ({ color: app(theme).muted }));

export const RoleCell = styled('td')({ textTransform: 'capitalize' });

export const ActionsCell = styled('td')({ whiteSpace: 'nowrap', '& > * + *': { marginLeft: 8 } });
