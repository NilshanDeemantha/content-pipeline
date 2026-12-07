import { styled } from '@mui/material/styles';
import { app } from '@/theme';

export const Root = styled('div')({ display: 'flex', flexDirection: 'column', gap: 8 });
export const Row = styled('div')({ display: 'flex', gap: 8, alignItems: 'flex-start' });
export const HiddenInput = styled('input')({ display: 'none' });
export const UploadError = styled('div')(({ theme }) => ({
  color: app(theme).danger.text,
  fontSize: 12,
}));
