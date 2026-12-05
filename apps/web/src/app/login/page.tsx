'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import type { UserDto } from '@upview/shared';
import {
  Alert,
  AuthShell,
  Field,
  FieldError,
  IconButton,
  Label,
  Muted,
  Submit,
} from '@/components/AuthShell';
import { ApiError, apiFetch } from '@/lib/api';
import { ME_KEY } from '@/lib/useRequireUser';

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
  const client = useQueryClient();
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
      client.clear();
      client.setQueryData(ME_KEY, user);
      setDone(user.email);
      router.replace(user.mustChangePassword ? '/change-password' : '/board');
    } catch (err) {
      setBanner(toBanner(err));
      if (err instanceof ApiError && err.code === 'INVALID_CREDENTIALS') setPass('');
      setBusy(false);
    }
  }

  return (
    <AuthShell
      headline="Every asset reviewed, approved and published on the record."
      lead="Sign in to create, review or publish, depending on the role your Brand Lead gave you."
      steps={[
        { color: '#94A3B8', title: 'Creator', text: 'Drafts and submits campaign assets' },
        { color: '#F59E0B', title: 'Reviewer', text: 'Approves or requests changes' },
        { color: '#6366F1', title: 'Brand Lead', text: 'Publishes and manages users' },
      ]}
    >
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
          <b>Signed in as {done}.</b> Opening the pipeline board…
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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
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
    </AuthShell>
  );
}
