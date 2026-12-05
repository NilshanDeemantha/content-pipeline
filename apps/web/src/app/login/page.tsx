'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useColorScheme, styled } from '@mui/material/styles';
import { AlertCircle, Eye, EyeOff, Lock, Mail, Moon, Sun } from 'lucide-react';
import type { UserDto } from '@upview/shared';
import { ApiError, apiFetch } from '@/lib/api';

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

const Step = styled('div')({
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

const Field = styled('div')(({ theme }) => ({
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

const IconButton = styled('button')(({ theme }) => ({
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

const Submit = styled('button')({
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

const Alert = styled('div')<{ tone: 'err' | 'warn' }>(({ tone }) => ({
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

const Label = styled('label')(({ theme }) => ({
  display: 'block',
  fontWeight: 600,
  fontSize: 13,
  marginBottom: 6,
  color: (theme.vars ?? theme).palette.text.primary,
}));
const Muted = styled('span')(({ theme }) => ({
  color: (theme.vars ?? theme).palette.text.secondary,
}));
const FieldError = styled('div')({ color: '#BE123C', fontSize: 12, marginTop: 6 });

type Banner = { tone: 'err' | 'warn'; title: string; text: string; code: string };

function toBanner(e: unknown): Banner {
  if (e instanceof ApiError) {
    if (e.code === 'INVALID_CREDENTIALS')
      return {
        tone: 'err',
        title: 'Email or password is incorrect',
        text: 'Check both and try again.',
        code: '401 INVALID_CREDENTIALS',
      };
    if (e.code === 'RATE_LIMITED') {
      const wait = e.retryAfter
        ? `Wait ${Math.ceil(e.retryAfter / 60)} min before trying again.`
        : 'Wait a minute before trying again.';
      return {
        tone: 'warn',
        title: 'Too many sign-in attempts',
        text: wait,
        code: '429 RATE_LIMITED',
      };
    }
    if (e.code === 'NETWORK')
      return {
        tone: 'err',
        title: "Can't reach the server",
        text: 'Check your connection. Nothing was sent.',
        code: 'NETWORK_ERROR',
      };
    return {
      tone: 'err',
      title: 'Something went wrong',
      text: 'Try again in a moment.',
      code: `${e.status} ${e.code}`,
    };
  }
  return {
    tone: 'err',
    title: 'Something went wrong',
    text: 'Try again in a moment.',
    code: 'UNKNOWN',
  };
}

export default function LoginPage() {
  const router = useRouter();
  const { mode, setMode } = useColorScheme();
  const dark = mode === 'dark';
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [emailErr, setEmailErr] = useState('');
  const [passErr, setPassErr] = useState('');

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (busy) return;
    setBanner(null);
    const e = email.trim();
    const eErr = !e
      ? 'Enter your email.'
      : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
        ? ''
        : 'Enter a valid email, like name@upview.io.';
    const pErr = pass ? '' : 'Enter your password.';
    setEmailErr(eErr);
    setPassErr(pErr);
    if (eErr || pErr) return;
    setBusy(true);
    try {
      const user = await apiFetch<UserDto>('/auth/login', {
        method: 'POST',
        body: { email: e, password: pass, remember },
      });
      setDone(user.email);
      router.replace(user.mustChangePassword ? '/change-password' : '/board');
    } catch (err) {
      setBanner(toBanner(err));
      if (err instanceof ApiError && err.code === 'INVALID_CREDENTIALS') setPass('');
      setBusy(false);
    }
  }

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
            Every asset reviewed, approved and published on the record.
          </h2>
          <p style={{ margin: '0 0 28px', color: '#C7D2FE', maxWidth: 420 }}>
            Sign in to create, review or publish, depending on the role your Brand Lead gave you.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              ['#94A3B8', 'Creator', 'Drafts and submits campaign assets'],
              ['#F59E0B', 'Reviewer', 'Approves or requests changes'],
              ['#6366F1', 'Brand Lead', 'Publishes and manages users'],
            ].map(([c, t, d]) => (
              <Step key={t}>
                <i
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: c,
                    flex: 'none',
                  }}
                />
                <div>
                  <b>{t}</b>
                  <br />
                  <span>{d}</span>
                </div>
              </Step>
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

        <Box>
          <div>
            <h1 style={{ margin: '0 0 4px', fontSize: 24, lineHeight: 1.25 }}>Sign in</h1>
            <Muted>Use the email your Brand Lead registered you with.</Muted>
          </div>

          {banner && (
            <Alert tone={banner.tone} role="alert">
              <AlertCircle size={16} style={{ marginTop: 2, flex: 'none' }} />
              <div>
                <b style={{ display: 'block' }}>{banner.title}</b>
                {banner.text} <code style={{ opacity: 0.75, fontSize: 12 }}>{banner.code}</code>
              </div>
            </Alert>
          )}
          {done && (
            <div role="status" style={{ fontSize: 13 }}>
              <b>Signed in as {done}</b> Opening the pipeline board…
            </div>
          )}

          <form
            onSubmit={submit}
            noValidate
            style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            <div>
              <Label htmlFor="lemail">Email</Label>
              <Field>
                <Mail size={16} />
                <input
                  id="lemail"
                  type="email"
                  autoComplete="username"
                  placeholder="name@upview.io"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailErr('');
                  }}
                  aria-invalid={!!emailErr}
                  aria-describedby={emailErr ? 'lemail-err' : undefined}
                />
              </Field>
              {emailErr && <FieldError id="lemail-err">{emailErr}</FieldError>}
            </div>
            <div>
              <div
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}
              >
                <Label htmlFor="lpass">Password</Label>
                <Muted style={{ fontSize: 12 }}>Forgot it? Ask your Brand Lead to reset it.</Muted>
              </div>
              <Field>
                <Lock size={16} />
                <input
                  id="lpass"
                  type={show ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={pass}
                  onChange={(e) => {
                    setPass(e.target.value);
                    setPassErr('');
                  }}
                  aria-invalid={!!passErr}
                  aria-describedby={passErr ? 'lpass-err' : undefined}
                />
                <IconButton
                  type="button"
                  style={{ position: 'absolute', right: 0 }}
                  onClick={() => setShow(!show)}
                  aria-label={show ? 'Hide password' : 'Show password'}
                  aria-pressed={show}
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </IconButton>
              </Field>
              {passErr && <FieldError id="lpass-err">{passErr}</FieldError>}
            </div>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                minHeight: 44,
                cursor: 'pointer',
                fontSize: 13,
              }}
            >
              <input
                type="checkbox"
                checked={remember}
                onChange={() => setRemember(!remember)}
                style={{ width: 16, height: 16, accentColor: '#4F46E5' }}
              />
              Keep me signed in for 7 days
            </label>
            <Submit type="submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </Submit>
          </form>

          <Muted style={{ fontSize: 13 }}>
            <b>No account?</b> Accounts are created by your Brand Lead from{' '}
            <code>Users → Add user</code>. There is no public sign-up.
          </Muted>
        </Box>
      </Main>
    </Root>
  );
}
