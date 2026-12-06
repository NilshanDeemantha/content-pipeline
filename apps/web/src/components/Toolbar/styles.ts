import { styled } from '@mui/material/styles';
import { Search } from 'lucide-react';
import { app } from '@/theme';

const on = { shouldForwardProp: (p: PropertyKey) => p !== 'on' };

export const Root = styled('section')({ display: 'flex', flexDirection: 'column', gap: 12 });

export const Row = styled('div')({ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' });

export const SearchBox = styled('div')({ position: 'relative', flex: '1 1 280px', maxWidth: 420 });

export const SearchIcon = styled(Search)(({ theme }) => ({
  position: 'absolute',
  left: 12,
  top: 14,
  color: app(theme).muted,
}));

export const Input = styled('input')(({ theme }) => ({
  minHeight: 44,
  border: `1px solid ${app(theme).border}`,
  borderRadius: 8,
  background: app(theme).surface,
  color: 'inherit',
  font: 'inherit',
  padding: '0 12px',
  '&:hover': { borderColor: app(theme).borderStrong },
}));

export const SearchInput = styled(Input)({ width: '100%', paddingLeft: 36 });

export const Select = Input.withComponent('select');

export const Spacer = styled('div')({ flex: 1 });

export const Seg = styled('div')(({ theme }) => ({
  display: 'inline-flex',
  padding: 3,
  gap: 2,
  background: app(theme).column,
  border: `1px solid ${app(theme).border}`,
  borderRadius: 10,
}));

export const SegBtn = styled('button', on)<{ on: boolean }>(({ theme, on }) => ({
  minHeight: 38,
  padding: '0 14px',
  border: 0,
  borderRadius: 8,
  font: 'inherit',
  fontSize: 13,
  fontWeight: on ? 600 : 500,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  color: on ? app(theme).text : app(theme).text3,
  background: on ? app(theme).surface : 'transparent',
  boxShadow: on ? app(theme).shadow.raised : 'none',
  '&:hover': { color: app(theme).text },
}));

export const Pills = styled('div')({ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' });

export const PillBtn = styled('button', on)<{ on: boolean }>(({ theme, on }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  minHeight: 44,
  padding: '0 14px',
  border: `1px solid ${on ? app(theme).text : app(theme).border}`,
  borderRadius: 999,
  font: 'inherit',
  fontSize: 13,
  fontWeight: 500,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  background: on ? app(theme).text : app(theme).surface,
  color: on ? app(theme).surface : app(theme).text2,
  '&:hover': on ? {} : { borderColor: app(theme).borderStrong, background: app(theme).subtle },
}));

export const PillCount = styled('span')({
  fontFamily: "'JetBrains Mono', ui-monospace, monospace",
  fontSize: 11,
  opacity: 0.7,
});

export const Divider = styled('span')(({ theme }) => ({
  width: 1,
  alignSelf: 'stretch',
  background: app(theme).borderStrong,
  margin: '4px 2px',
}));

export const PrivacyNote = styled('div')(({ theme }) => ({
  fontSize: 12,
  color: app(theme).muted,
  display: 'flex',
  alignItems: 'center',
  gap: 6,
}));
