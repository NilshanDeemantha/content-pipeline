import { styled } from '@mui/material/styles';
import { app } from '@/theme';

export const Columns = styled('div')({ display: 'flex', gap: 24 });

export const Column = styled('div')({ flex: 1, minWidth: 0 });

/** One field's value; highlighted when it differs between the two versions. */
export const Value = styled('p', { shouldForwardProp: (p) => p !== 'changed' })<{
  changed: boolean;
}>(({ theme, changed }) => ({
  overflowWrap: 'anywhere',
  padding: changed ? '4px 6px' : undefined,
  borderRadius: 6,
  background: changed ? app(theme).warning.bg : undefined,
}));
