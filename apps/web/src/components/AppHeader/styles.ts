import MenuItem from '@mui/material/MenuItem';
import { styled } from '@mui/material/styles';
import { Button } from '@/components/Button';
import { app } from '@/theme';

export const Bar = styled('header')(({ theme }) => ({
  background: app(theme).surface,
  borderBottom: `1px solid ${app(theme).border}`,
  padding: '12px 24px',
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '12px 16px',
}));

export const Brand = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  flex: '1 1 240px',
  minWidth: 0,
});

export const Logo = styled('span')(({ theme }) => ({
  width: 34,
  height: 34,
  borderRadius: 9,
  background: app(theme).primary,
  color: app(theme).onPrimary,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 700,
  fontSize: 17,
}));

export const BrandName = styled('div')({ fontWeight: 700, fontSize: 15, lineHeight: 1.2 });
export const BrandSub = styled('div')(({ theme }) => ({ fontSize: 12, color: app(theme).muted }));

export const Actions = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  flexWrap: 'wrap',
  justifyContent: 'flex-end',
});

export const LiveStatus = styled('span', { shouldForwardProp: (p) => p !== 'live' })<{
  live: boolean;
}>(({ theme, live }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  fontSize: 12,
  fontWeight: 600,
  color: live ? app(theme).live.text : app(theme).muted,
}));

export const LiveDot = styled('span', { shouldForwardProp: (p) => p !== 'live' })<{
  live: boolean;
}>(({ theme, live }) => ({
  width: 8,
  height: 8,
  borderRadius: '50%',
  background: live ? app(theme).live.dot : app(theme).live.off,
}));

export const UserBtn = styled(Button)({ borderRadius: 999, padding: '0 10px 0 6px', gap: 10 });
export const UserText = styled('span')({ textAlign: 'left', lineHeight: 1.2 });
export const UserName = styled('span')({ display: 'block', fontSize: 13 });
export const UserRole = styled('span')(({ theme }) => ({
  fontSize: 11,
  color: app(theme).muted,
  textTransform: 'capitalize',
  fontWeight: 400,
}));

export const MenuHead = styled('div')(({ theme }) => ({
  padding: '6px 16px 10px',
  borderBottom: `1px solid ${app(theme).border}`,
  marginBottom: 4,
}));
export const MenuName = styled('div')({ fontWeight: 600 });
export const MenuEmail = styled('div')(({ theme }) => ({
  fontSize: 11,
  color: app(theme).muted,
  fontFamily: "'JetBrains Mono', ui-monospace, monospace",
}));
export const MenuRow = styled(MenuItem)({ minHeight: 44, gap: 8 }) as typeof MenuItem;
