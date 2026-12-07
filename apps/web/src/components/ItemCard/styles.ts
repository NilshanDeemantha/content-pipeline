import { keyframes, styled } from '@mui/material/styles';
import { Saving } from '@/components/Saving';
import { Button } from '@/components/Button';
import { app } from '@/theme';

const glow = keyframes({ '50%': { boxShadow: '0 0 0 4px var(--saving-glow)' } });

export const Card = styled('article', {
  shouldForwardProp: (p) => p !== 'saving',
})<{ saving: boolean }>(({ theme, saving }) => ({
  position: 'relative',
  background: app(theme).surface,
  border: `1px solid ${saving ? app(theme).primary : app(theme).border}`,
  ...(saving && {
    '--saving-glow': `color-mix(in srgb, ${app(theme).primary} 18%, transparent)`,
    animation: `${glow} 1s ease-in-out infinite`,
    '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
  }),
  borderRadius: 10,
  padding: 14,
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  '&:hover': { boxShadow: app(theme).shadow.card, transform: 'translateY(-1px)' },
}));

export const Chips = styled('div')({ display: 'flex', alignItems: 'center', gap: 6 });

export const CardSaving = styled(Saving)({ marginLeft: 'auto' });

export const Title = styled('h3')({ margin: 0, fontSize: 14 });

// The whole card is clickable through the title button's ::after overlay, so keyboard users get one tab stop per card.
export const Open = styled(Button)(({ theme }) => ({
  fontWeight: 600,
  lineHeight: 1.35,
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
  '&::after': { content: '""', position: 'absolute', inset: 0, borderRadius: 10 },
  '&:focus-visible': { outline: 'none' },
  '&:focus-visible::after': { outline: `2px solid ${app(theme).focus}`, outlineOffset: 2 },
}));

export const Description = styled('p')(({ theme }) => ({
  margin: 0,
  fontSize: 13,
  color: app(theme).muted,
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
}));

export const Footer = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  fontSize: 12,
  borderTop: `1px solid ${app(theme).column}`,
  paddingTop: 10,
}));

export const Author = styled('span')({ fontWeight: 500 });

export const Meta = styled('span')({
  marginLeft: 'auto',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 10,
});

export const Approvals = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 2,
  color: app(theme).muted,
}));
