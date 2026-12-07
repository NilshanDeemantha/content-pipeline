'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import type { UserDto } from '@upview/shared';
import { Button } from '@/components/Button';
import { AuthShell } from '@/components/AuthShell';
import {
  AuthBanner,
  Checkbox,
  CheckboxLabel,
  Field,
  FieldError,
  Form,
  Heading,
  Label,
  LabelRow,
  Muted,
  Note,
  RevealButton,
  StatusText,
  type Banner,
} from '@/components/AuthForm';
import { ApiError, apiFetch } from '@/lib/api';
import { takeSignedOut } from '@/lib/signedOut';
import { ME_KEY } from '@/lib/useRequireUser';

const SIGNED_OUT: Banner = {
  tone: 'warn',
  title: 'You were signed out',
  text: 'Your session ended, or your Brand Lead deactivated your account. Sign in again; if that does not work, ask your Brand Lead.',
  code: '401 UNAUTHENTICATED',
};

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

export function LoginForm() {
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
  // Sent here by a 401 in the middle of a session: say so instead of a silent jump to sign-in.
  useEffect(() => {
    if (takeSignedOut()) setBanner(SIGNED_OUT);
  }, []);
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
        { tone: 'creator', title: 'Creator', text: 'Drafts and submits campaign assets' },
        { tone: 'reviewer', title: 'Reviewer', text: 'Approves or requests changes' },
        { tone: 'lead', title: 'Brand Lead', text: 'Publishes and manages users' },
      ]}
    >
      <div>
        <Heading>Sign in</Heading>
        <Muted>Use the email your Brand Lead registered you with.</Muted>
      </div>

      {banner && <AuthBanner banner={banner} />}
      {done && (
        <StatusText role="status">
          <b>Signed in as {done}.</b> Opening the pipeline board…
        </StatusText>
      )}

      <Form onSubmit={submit} noValidate>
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
          <LabelRow>
            <Label htmlFor="lpass">Password</Label>
          </LabelRow>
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
            <RevealButton
              variant="ghost"
              iconOnly
              onClick={() => setShow(!show)}
              aria-label={show ? 'Hide password' : 'Show password'}
              aria-pressed={show}
            >
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </RevealButton>
          </Field>
          {passErr && <FieldError id="lpass-err">{passErr}</FieldError>}
        </div>
        <CheckboxLabel>
          <Checkbox type="checkbox" checked={remember} onChange={() => setRemember(!remember)} />
          Keep me signed in for 7 days
        </CheckboxLabel>
        <Button variant="primary" type="submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
      </Form>

      <Note>
        <b>No account?</b> Accounts are created by your Brand Lead from{' '}
        <code>Users → Add user</code>. There is no public sign-up.
      </Note>
    </AuthShell>
  );
}
