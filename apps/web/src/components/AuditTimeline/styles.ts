import { styled } from '@mui/material/styles';
import { app } from '@/theme';

export const Heading = styled('h3')({ margin: '8px 0' });

export const List = styled('ol')({
  listStyle: 'none',
  padding: 0,
  margin: 0,
  display: 'grid',
  gap: 8,
});

export const When = styled('small')(({ theme }) => ({ color: app(theme).muted }));

export const Comment = styled('div')(({ theme }) => ({ color: app(theme).text2 }));
