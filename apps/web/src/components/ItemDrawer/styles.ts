import Drawer from '@mui/material/Drawer';
import { styled } from '@mui/material/styles';
import { app } from '@/theme';

export const Panel = styled(Drawer)(({ theme }) => ({
  '& .MuiDrawer-paper': {
    width: 520,
    background: app(theme).surface,
    [theme.breakpoints.down('sm')]: { width: '100%' },
  },
}));

/** Narrow body for the loading and error states. */
export const StateBody = styled('div')({ padding: 24, width: 360 });

export const Body = styled('div')({
  padding: 24,
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
});

export const Head = styled('div')({ display: 'flex', alignItems: 'center', gap: 8 });

export const Spacer = styled('span')({ flex: 1 });

export const LockNote = styled('small')(({ theme }) => ({ color: app(theme).muted }));

export const Row = styled('div')({ display: 'flex', gap: 8 });

export const ActionBar = styled('section')({ display: 'flex', flexWrap: 'wrap', gap: 8 });
