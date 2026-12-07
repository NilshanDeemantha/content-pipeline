import { styled } from '@mui/material/styles';
import { Button } from '@/components/Button';
import { app } from '@/theme';

export const Root = styled('div')({ display: 'flex', flexDirection: 'column', gap: 10 });

export const Head = styled('div')({ display: 'flex', alignItems: 'baseline', gap: 8 });
export const Label = styled('span')({ fontWeight: 600, fontSize: 13 });
export const Hint = styled('span')(({ theme }) => ({ fontSize: 12, color: app(theme).muted }));

/** One wide tile for a single file, two columns for more. */
export const Grid = styled('div', { shouldForwardProp: (p) => p !== 'single' })<{
  single: boolean;
}>(({ single }) => ({
  display: 'grid',
  gridTemplateColumns: single ? '1fr' : 'repeat(2, minmax(0, 1fr))',
  gap: 8,
}));

export const Tile = styled('div')({ position: 'relative' });

export const Remove = styled(Button)({ position: 'absolute', top: 6, right: 6 });

export const AddButton = styled(Button)({ alignSelf: 'flex-start' });

export const HiddenInput = styled('input')({ display: 'none' });

export const ErrorText = styled('div')(({ theme }) => ({
  color: app(theme).danger.text,
  fontSize: 12,
}));

export const Empty = styled('div')(({ theme }) => ({ fontSize: 13, color: app(theme).muted }));
