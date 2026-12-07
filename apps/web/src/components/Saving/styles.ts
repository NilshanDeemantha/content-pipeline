import { keyframes, styled } from '@mui/material/styles';
import { app } from '@/theme';

const pulse = keyframes({ '0%, 100%': { opacity: 1 }, '50%': { opacity: 0.35 } });

export const Root = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  fontSize: 11,
  fontWeight: 600,
  color: app(theme).primaryText,
  animation: `${pulse} 1s ease-in-out infinite`,
  '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
}));

export const Dot = styled('i')(({ theme }) => ({
  width: 7,
  height: 7,
  borderRadius: '50%',
  background: app(theme).primary,
}));
