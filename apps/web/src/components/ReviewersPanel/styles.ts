import { styled } from '@mui/material/styles';
import { app } from '@/theme';

export const Heading = styled('h3')({ margin: '8px 0' });

export const Row = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '4px 0',
});

export const Verdict = styled('small', { shouldForwardProp: (p) => p !== 'verdict' })<{
  verdict: 'approve' | 'request_changes' | null;
}>(({ theme, verdict }) => ({
  color:
    verdict === 'approve'
      ? app(theme).success.text
      : verdict === 'request_changes'
        ? app(theme).danger.text
        : app(theme).muted,
}));

export const Needs = styled('small')(({ theme }) => ({ color: app(theme).muted }));
