import { styled } from '@mui/material/styles';
import { app } from '@/theme';

export const Warning = styled('p')(({ theme }) => ({
  marginTop: 0,
  padding: '10px 12px',
  borderRadius: 8,
  border: `1px solid ${app(theme).warning.border}`,
  background: app(theme).warning.bg,
  color: app(theme).warning.text,
}));
