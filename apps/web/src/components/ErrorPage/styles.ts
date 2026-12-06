import Link from 'next/link';
import { styled } from '@mui/material/styles';
import { app } from '@/theme';

export const Main = styled('main')({
  minHeight: '70vh',
  display: 'grid',
  placeItems: 'center',
  padding: 24,
  textAlign: 'center',
});

export const Code = styled('p')(({ theme }) => ({
  margin: 0,
  fontWeight: 600,
  color: app(theme).primaryText,
}));

export const Title = styled('h1')({ margin: '4px 0 8px', fontSize: 24 });

export const Text = styled('p')(({ theme }) => ({ margin: '0 0 20px', color: app(theme).muted }));

export const BackLink = styled(Link)(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: 44,
  padding: '0 16px',
  borderRadius: 8,
  background: app(theme).primary,
  color: app(theme).onPrimary,
  fontWeight: 600,
  textDecoration: 'none',
  '&:hover': { background: app(theme).primaryHover },
}));
