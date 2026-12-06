import { styled } from '@mui/material/styles';
import { AlertCircle } from 'lucide-react';
import { app } from '@/theme';

export const Heading = styled('h1')({ margin: '0 0 4px', fontSize: 24, lineHeight: 1.25 });

export const Form = styled('form')({ display: 'flex', flexDirection: 'column', gap: 16 });

export const Field = styled('div')(({ theme }) => ({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  '& input': {
    width: '100%',
    minHeight: 44,
    font: 'inherit',
    color: 'inherit',
    border: `1px solid ${app(theme).border}`,
    borderRadius: 8,
    background: app(theme).surface,
    padding: '0 44px 0 38px',
  },
  '& input:hover': { borderColor: app(theme).muted },
  '& input[aria-invalid="true"]': { borderColor: app(theme).danger.accent },
  '& > svg': {
    position: 'absolute',
    left: 12,
    color: app(theme).muted,
    pointerEvents: 'none',
  },
}));

/** Show / hide password button inside a Field. */
export const RevealButton = styled('button')(({ theme }) => ({
  position: 'absolute',
  right: 0,
  minWidth: 44,
  minHeight: 44,
  border: 0,
  background: 'transparent',
  borderRadius: 6,
  color: app(theme).muted,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
}));

export const Submit = styled('button')(({ theme }) => ({
  minHeight: 44,
  borderRadius: 8,
  border: `1px solid ${app(theme).primary}`,
  background: app(theme).primary,
  color: app(theme).onPrimary,
  font: 'inherit',
  fontWeight: 600,
  cursor: 'pointer',
  '&:hover:not(:disabled)': {
    background: app(theme).primaryHover,
    borderColor: app(theme).primaryHover,
  },
  '&:disabled': { opacity: 0.6, cursor: 'progress' },
}));

export const Alert = styled('div', { shouldForwardProp: (p) => p !== 'tone' })<{
  tone: 'err' | 'warn';
}>(({ theme, tone }) => {
  const c = tone === 'err' ? app(theme).danger : app(theme).warning;
  return {
    display: 'flex',
    gap: 10,
    alignItems: 'flex-start',
    border: '1px solid',
    borderRadius: 10,
    padding: '12px 14px',
    fontSize: 13,
    background: c.bg,
    borderColor: c.border,
    color: c.text,
  };
});
export const AlertIcon = styled(AlertCircle)({ marginTop: 2, flex: 'none' });
export const AlertTitle = styled('b')({ display: 'block' });
export const AlertCode = styled('code')({ opacity: 0.75, fontSize: 12 });

export const Label = styled('label')(({ theme }) => ({
  display: 'block',
  fontWeight: 600,
  fontSize: 13,
  marginBottom: 6,
  color: app(theme).text,
}));
export const LabelRow = styled('div')({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
});

export const Muted = styled('span')(({ theme }) => ({ color: app(theme).muted }));
export const Hint = styled(Muted)({ fontSize: 12 });
export const Note = styled(Muted)({ fontSize: 13 });

export const FieldError = styled('div')(({ theme }) => ({
  color: app(theme).danger.text,
  fontSize: 12,
  marginTop: 6,
}));

export const StatusText = styled('div')({ fontSize: 13 });

export const CheckboxLabel = styled('label')({
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  minHeight: 44,
  cursor: 'pointer',
  fontSize: 13,
});
export const Checkbox = styled('input')(({ theme }) => ({
  width: 16,
  height: 16,
  accentColor: app(theme).primary,
}));

export const Rules = styled('ul')({
  listStyle: 'none',
  margin: 0,
  padding: '12px 14px',
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  fontSize: 13,
});
export const Rule = styled('li', { shouldForwardProp: (p) => p !== 'state' })<{
  state: 'ok' | 'bad' | 'idle';
}>(({ theme, state }) => ({
  color:
    state === 'ok' ? app(theme).success.text : state === 'bad' ? app(theme).danger.text : undefined,
}));

export const LinkButton = styled('button')(({ theme }) => ({
  border: 0,
  background: 'none',
  padding: 0,
  color: app(theme).primaryText,
  font: 'inherit',
  fontWeight: 600,
  cursor: 'pointer',
  textDecoration: 'underline',
  minHeight: 24,
}));
