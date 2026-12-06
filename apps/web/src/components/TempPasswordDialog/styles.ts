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

export const Password = styled('code')(({ theme }) => ({
  display: 'block',
  padding: 12,
  fontSize: 16,
  fontFamily: "'JetBrains Mono', ui-monospace, monospace",
  border: `1px solid ${app(theme).borderStrong}`,
  borderRadius: 8,
  background: app(theme).subtle,
  userSelect: 'all',
}));
