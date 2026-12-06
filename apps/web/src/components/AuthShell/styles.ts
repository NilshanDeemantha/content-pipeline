import { styled } from '@mui/material/styles';
import { app, type StepTone } from '@/theme';

export const Root = styled('div')(({ theme }) => ({
  minHeight: '100vh',
  display: 'grid',
  gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)',
  background: app(theme).bg,
  color: app(theme).text,
  position: 'relative',
  '@media (max-width:900px)': { gridTemplateColumns: 'minmax(0,1fr)' },
}));

export const Side = styled('aside')(({ theme }) => ({
  background: app(theme).brand.panel,
  color: app(theme).brand.panelText,
  padding: '48px 56px',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  gap: 40,
  '@media (max-width:900px)': { display: 'none' },
}));

export const Brand = styled('div')({ display: 'flex', alignItems: 'center', gap: 12 });

export const Logo = styled('span')(({ theme }) => ({
  width: 40,
  height: 40,
  borderRadius: 10,
  background: app(theme).brand.logoBg,
  color: app(theme).brand.logoText,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 700,
  fontSize: 19,
  flex: 'none',
}));

export const BrandName = styled('div')(({ theme }) => ({
  fontWeight: 700,
  fontSize: 16,
  color: app(theme).brand.panelTextStrong,
}));

export const BrandSub = styled('div')(({ theme }) => ({
  fontSize: 12,
  color: app(theme).brand.panelTextMuted,
}));

export const Headline = styled('h2')(({ theme }) => ({
  margin: '0 0 8px',
  fontSize: 28,
  lineHeight: 1.2,
  color: app(theme).brand.panelTextStrong,
  maxWidth: 420,
}));

export const Lead = styled('p')(({ theme }) => ({
  margin: '0 0 28px',
  color: app(theme).brand.panelTextMuted,
  maxWidth: 420,
}));

export const Steps = styled('div')({ display: 'flex', flexDirection: 'column', gap: 10 });

export const StepBox = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  background: app(theme).brand.panelCard,
  border: `1px solid ${app(theme).brand.panelCardBorder}`,
  borderRadius: 10,
  padding: '12px 14px',
  '& b': { color: app(theme).brand.panelTextStrong },
  '& span': { fontSize: 12, color: app(theme).brand.panelTextMuted },
}));

export const StepDot = styled('i', { shouldForwardProp: (p) => p !== 'tone' })<{ tone: StepTone }>(
  ({ theme, tone }) => ({
    width: 10,
    height: 10,
    borderRadius: '50%',
    background: app(theme).brand.step[tone],
    flex: 'none',
  }),
);

export const Footnote = styled('div')(({ theme }) => ({
  fontSize: 12,
  color: app(theme).brand.panelTextFaint,
}));

export const Main = styled('main')({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '40px 24px',
  '@media (max-width:900px)': { justifyContent: 'flex-start', padding: '72px 20px 32px' },
});

export const ThemeToggle = styled('button')(({ theme }) => ({
  position: 'absolute',
  top: 16,
  right: 16,
  minWidth: 44,
  minHeight: 44,
  border: 0,
  background: 'transparent',
  borderRadius: 6,
  color: app(theme).muted,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
}));

export const Content = styled('div')({
  width: '100%',
  maxWidth: 400,
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
});
