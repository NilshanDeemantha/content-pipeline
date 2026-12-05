'use client';
import type { ReactNode } from 'react';
import { styled, useColorScheme } from '@mui/material/styles';
import { Moon, Sun } from 'lucide-react';

const Root = styled('div')(({ theme }) => ({
  minHeight: '100vh',
  display: 'grid',
  gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)',
  background: (theme.vars ?? theme).palette.background.default,
  color: (theme.vars ?? theme).palette.text.primary,
  position: 'relative',
  '@media (max-width:900px)': { gridTemplateColumns: 'minmax(0,1fr)' },
}));

const Side = styled('aside')({
  background: '#312E81',
  color: '#E0E7FF',
  padding: '48px 56px',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  gap: 40,
  '@media (max-width:900px)': { display: 'none' },
});

const Logo = styled('span')({
  width: 40,
  height: 40,
  borderRadius: 10,
  background: '#fff',
  color: '#4F46E5',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 700,
  fontSize: 19,
  flex: 'none',
});

const StepBox = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  background: 'rgba(255,255,255,.07)',
  border: '1px solid rgba(255,255,255,.12)',
  borderRadius: 10,
  padding: '12px 14px',
  '& b': { color: '#fff' },
  '& span': { fontSize: 12, color: '#C7D2FE' },
});

const Main = styled('main')({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '40px 24px',
  '@media (max-width:900px)': { justifyContent: 'flex-start', padding: '72px 20px 32px' },
});

const Box = styled('div')({
  width: '100%',
  maxWidth: 400,
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
});

export const Field = styled('div')(({ theme }) => ({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  '& input': {
    width: '100%',
    minHeight: 44,
    font: 'inherit',
    color: 'inherit',
    border: `1px solid ${(theme.vars ?? theme).palette.divider}`,
    borderRadius: 8,
    background: (theme.vars ?? theme).palette.background.paper,
    padding: '0 44px 0 38px',
  },
  '& input:hover': { borderColor: (theme.vars ?? theme).palette.text.secondary },
  '& input[aria-invalid="true"]': { borderColor: '#F43F5E' },
  '& > svg': {
    position: 'absolute',
    left: 12,
    color: (theme.vars ?? theme).palette.text.secondary,
    pointerEvents: 'none',
  },
}));

export const IconButton = styled('button')(({ theme }) => ({
  minWidth: 44,
  minHeight: 44,
  border: 0,
  background: 'transparent',
  borderRadius: 6,
  color: (theme.vars ?? theme).palette.text.secondary,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
}));

export const Submit = styled('button')({
  minHeight: 44,
  borderRadius: 8,
  border: '1px solid #4F46E5',
  background: '#4F46E5',
  color: '#fff',
  font: 'inherit',
  fontWeight: 600,
  cursor: 'pointer',
  '&:hover:not(:disabled)': { background: '#4338CA', borderColor: '#4338CA' },
  '&:disabled': { opacity: 0.6, cursor: 'progress' },
});

export const Alert = styled('div', { shouldForwardProp: (p) => p !== 'tone' })<{
  tone: 'err' | 'warn';
}>(({ tone }) => ({
  display: 'flex',
  gap: 10,
  alignItems: 'flex-start',
  border: '1px solid',
  borderRadius: 10,
  padding: '12px 14px',
  fontSize: 13,
  ...(tone === 'err'
    ? { background: 'rgba(244,63,94,.1)', borderColor: '#FDA4AF', color: '#BE123C' }
    : { background: 'rgba(245,158,11,.12)', borderColor: '#FCD34D', color: '#92400E' }),
}));

export const Label = styled('label')(({ theme }) => ({
  display: 'block',
  fontWeight: 600,
  fontSize: 13,
  marginBottom: 6,
  color: (theme.vars ?? theme).palette.text.primary,
}));
export const Muted = styled('span')(({ theme }) => ({
  color: (theme.vars ?? theme).palette.text.secondary,
}));
export const FieldError = styled('div')({ color: '#BE123C', fontSize: 12, marginTop: 6 });

export type StepItem = { color: string; title: string; text: string };

/** Two-panel layout shared by the sign-in and set-new-password pages (docs/design/Login.dc.html). */
export function AuthShell({
  headline,
  lead,
  steps,
  children,
}: {
  headline: string;
  lead: string;
  steps: StepItem[];
  children: ReactNode;
}) {
  const { mode, setMode } = useColorScheme();
  const dark = mode === 'dark';
  return (
    <Root>
      <Side aria-hidden="true">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Logo>U</Logo>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, color: '#fff' }}>
              Content Review Pipeline
            </div>
            <div style={{ fontSize: 12, color: '#C7D2FE' }}>Upview · Campaign assets</div>
          </div>
        </div>
        <div>
          <h2
            style={{
              margin: '0 0 8px',
              fontSize: 28,
              lineHeight: 1.2,
              color: '#fff',
              maxWidth: 420,
            }}
          >
            {headline}
          </h2>
          <p style={{ margin: '0 0 28px', color: '#C7D2FE', maxWidth: 420 }}>{lead}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {steps.map((s) => (
              <StepBox key={s.title}>
                <i
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: s.color,
                    flex: 'none',
                  }}
                />
                <div>
                  <b>{s.title}</b>
                  <br />
                  <span>{s.text}</span>
                </div>
              </StepBox>
            ))}
          </div>
        </div>
        <div style={{ fontSize: 12, color: '#A5B4FC' }}>
          Every action is written to the audit trail.
        </div>
      </Side>
      <Main>
        <IconButton
          type="button"
          onClick={() => setMode(dark ? 'light' : 'dark')}
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          style={{ position: 'absolute', top: 16, right: 16 }}
        >
          {dark ? <Sun size={16} /> : <Moon size={16} />}
        </IconButton>
        <Box>{children}</Box>
      </Main>
    </Root>
  );
}
