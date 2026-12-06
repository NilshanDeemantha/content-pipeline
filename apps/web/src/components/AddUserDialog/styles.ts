import { styled } from '@mui/material/styles';
import { app } from '@/theme';

export const FormError = styled('p')(({ theme }) => ({
  color: app(theme).danger.text,
  fontSize: 13,
}));
