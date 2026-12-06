import { styled } from '@mui/material/styles';
import type { Status } from '@upview/shared';
import { app } from '@/theme';

const notStatus = { shouldForwardProp: (p: PropertyKey) => p !== 'status' };

export const StatusDot = styled(
  'span',
  notStatus,
)<{ status: Status }>(({ theme, status }) => ({
  width: 8,
  height: 8,
  borderRadius: '50%',
  flex: 'none',
  display: 'inline-block',
  background: app(theme).status[status].dot,
}));

export const Pill = styled(
  'span',
  notStatus,
)<{ status: Status }>(({ theme, status }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  border: '1px solid',
  borderRadius: 999,
  padding: '1px 8px',
  fontSize: 11,
  fontWeight: 600,
  whiteSpace: 'nowrap',
  background: app(theme).status[status].bg,
  borderColor: app(theme).status[status].border,
  color: app(theme).status[status].text,
}));
