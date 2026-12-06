import { styled } from '@mui/material/styles';
import { app } from '@/theme';

export const Main = styled('main')({ maxWidth: 1100, margin: '0 auto', padding: 24 });

export const TitleRow = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  flexWrap: 'wrap',
});

export const Title = styled('h1')({ margin: 0, flex: 1 });

export const Filters = styled('div')({ display: 'flex', gap: 8, margin: '16px 0' });

export const LoadError = styled('p')(({ theme }) => ({ color: app(theme).danger.text }));
