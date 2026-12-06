import { styled } from '@mui/material/styles';
import { app } from '@/theme';

export const Mono = styled('span')({
  fontFamily: "'JetBrains Mono', ui-monospace, monospace",
  fontSize: 12,
});

export const FaintMono = styled(Mono)({ opacity: 0.65 });

export const IdChip = styled(Mono)(({ theme }) => ({
  border: `1px solid ${app(theme).border}`,
  borderRadius: 6,
  padding: '1px 6px',
}));

/** Visually hidden but read by screen readers. */
export const SrOnly = styled('span')({
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
});

export const SrOnlyLabel = SrOnly.withComponent('label');
