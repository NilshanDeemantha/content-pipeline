import { styled } from '@mui/material/styles';
import { Saving } from '@/components/Saving';
import { Button } from '@/components/Button';
import { app } from '@/theme';

export const Wrap = styled('div')(({ theme }) => ({
  background: app(theme).surface,
  border: `1px solid ${app(theme).border}`,
  borderRadius: 12,
  overflowX: 'auto',
}));

export const Table = styled('table')(({ theme }) => ({
  width: '100%',
  borderCollapse: 'collapse',
  minWidth: 960,
  '& th': {
    textAlign: 'left',
    fontSize: 11,
    letterSpacing: '.06em',
    textTransform: 'uppercase',
    color: app(theme).muted,
    fontWeight: 600,
    padding: '10px 14px',
    borderBottom: `1px solid ${app(theme).border}`,
    background: app(theme).subtle,
  },
  '& td': {
    padding: '12px 14px',
    borderBottom: `1px solid ${app(theme).border}`,
    verticalAlign: 'middle',
  },
  '& tbody tr:hover td': { background: app(theme).subtle },
}));

export const SortBtn = styled(Button)({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  minHeight: 24,
});

export const TitleCell = styled('td')({ maxWidth: 320 });

export const TitleBtn = styled(Button)(({ theme }) => ({
  fontWeight: 600,
  '&:hover': { color: app(theme).primaryText },
}));

export const Description = styled('div')(({ theme }) => ({
  fontSize: 13,
  color: app(theme).muted,
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  maxWidth: 300,
}));

export const Person = styled('span')({ display: 'inline-flex', alignItems: 'center', gap: 8 });

export const Reviews = styled('td')(({ theme }) => ({ fontSize: 13, color: app(theme).text3 }));

export const RowSaving = styled(Saving)({ marginLeft: 8 });
