'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Lock } from 'lucide-react';
import type { UserDto } from '@upview/shared';
import { Button } from '@/components/Button';
import { AuthShell } from '@/components/AuthShell';
import {
  AuthBanner,
  Field,
  FieldError,
  Form,
  Heading,
  Label,
  Muted,
  Note,
  RevealButton,
  Rule,
  Rules,
  type Banner,
} from '@/components/AuthForm';
import { SrOnly } from '@/components/Code';
import { ApiError, apiFetch } from '@/lib/api';
import { ME_KEY, useRequireUser } from '@/lib/useRequireUser';

function toBanner(e: unknown): Banner {
  if (e instanceof ApiError) {
    if (e.code === 'INVALID_CREDENTIALS')
      return {
        tone: 'err',
        title: 'Current password is incorrect',
        text: 'Check the password you signed in with.',
        code: '401 INVALID_CREDENTIALS',
      };
    if (e.code === 'RATE_LIMITED')
      return {
        tone: 'warn',
        title: 'Too many attempts',
        text: 'Wait a minute before trying again.',
        code: '429 RATE_LIMITED',
      };
    if (e.code === 'NETWORK')
      return {
        tone: 'err',
        title: "Can't reach the server",
        text: 'Check your connection. Your password was not changed.',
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

export function ChangePasswordForm() {
  const router = useRouter();
  const client = useQueryClient();
  const user = useRequireUser();
  const [cur, setCur] = useState('');
  const [nw, setNw] = useState('');
  const [cf, setCf] = useState('');
  const [show, setShow] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [curErr, setCurErr] = useState('');
  const [banner, setBanner] = useState<Banner | null>(null);

  const checks = [
    { ok: nw.length >= 8 && nw.length <= 128, text: '8 to 128 characters' },
    { ok: !!nw && nw === cf, text: 'Both new passwords match' },
    { ok: !!nw && nw !== cur, text: 'Different from your current password' },
  ];
  const type = show ? 'text' : 'password';

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (busy) return;
    setBanner(null);
    const cErr = cur ? '' : 'Enter the password you signed in with.';
    setCurErr(cErr);
    setTried(true);
    if (cErr || !checks.every((c) => c.ok)) return;
    setBusy(true);
    try {
      const updated = await apiFetch<UserDto>('/auth/change-password', {
        method: 'POST',
        body: { currentPassword: cur, newPassword: nw, confirmPassword: cf },
      });
      client.setQueryData(ME_KEY, updated);
      router.replace('/board');
    } catch (err) {
      setBanner(toBanner(err));
      if (err instanceof ApiError && err.code === 'INVALID_CREDENTIALS') setCur('');
      setBusy(false);
    }
  }

  async function signOut() {
    await apiFetch('/auth/logout', { method: 'POST', body: {} }).catch(() => undefined);
    client.clear();
    router.replace('/login');
  }

  if (!user) return null;
  return (
    <AuthShell
      headline={
        user.mustChangePassword ? 'One last step before you start.' : 'Keep your account secure.'
      }
      lead={
        user.mustChangePassword
          ? 'Your Brand Lead created your account with a temporary password. Replace it with one only you know.'
          : 'Choose a new password. Your other sessions will be signed out.'
      }
      steps={[
        { tone: 'done', title: 'Signed in with temporary password', text: 'Done' },
        { tone: 'current', title: 'Choose your own password', text: 'You are here' },
        { tone: 'next', title: 'Open the pipeline board', text: 'Next' },
      ]}
    >
      <div>
        <Heading>Set a new password</Heading>
        <Muted>
          Signed in as {user.email}.
          {user.mustChangePassword ? ' You must do this before using the app.' : ''}
        </Muted>
      </div>

      {banner && <AuthBanner banner={banner} />}

      <Form onSubmit={submit} noValidate>
        <div>
          <Label htmlFor="cpcur">Current password</Label>
          <Field>
            <Lock size={16} />
            <input
              id="cpcur"
              type={type}
              autoComplete="current-password"
              value={cur}
              onChange={(e) => {
                setCur(e.target.value);
                setCurErr('');
              }}
              aria-invalid={!!curErr}
              aria-describedby={curErr ? 'cpcur-err' : undefined}
            />
          </Field>
          {curErr && <FieldError id="cpcur-err">{curErr}</FieldError>}
        </div>
        <div>
          <Label htmlFor="cpnew">New password</Label>
          <Field>
            <Lock size={16} />
            <input
              id="cpnew"
              type={type}
              autoComplete="new-password"
              value={nw}
              onChange={(e) => setNw(e.target.value)}
              aria-invalid={tried && !(checks[0]!.ok && checks[2]!.ok)}
              aria-describedby="cp-rules"
            />
            <RevealButton
              variant="ghost"
              iconOnly
              onClick={() => setShow(!show)}
              aria-label={show ? 'Hide passwords' : 'Show passwords'}
              aria-pressed={show}
            >
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </RevealButton>
          </Field>
        </div>
        <div>
          <Label htmlFor="cpconf">Confirm new password</Label>
          <Field>
            <Lock size={16} />
            <input
              id="cpconf"
              type={type}
              autoComplete="new-password"
              value={cf}
              onChange={(e) => setCf(e.target.value)}
              aria-invalid={tried && !checks[1]!.ok}
              aria-describedby="cp-rules"
            />
          </Field>
        </div>
        <Rules id="cp-rules">
          {checks.map((c) => (
            <Rule key={c.text} state={c.ok ? 'ok' : tried ? 'bad' : 'idle'}>
              <span aria-hidden="true">{c.ok ? '✓' : tried ? '✕' : '•'}</span> {c.text}
              <SrOnly>{c.ok ? ' (done)' : ' (not yet)'}</SrOnly>
            </Rule>
          ))}
        </Rules>
        <Button variant="primary" type="submit" disabled={busy}>
          {busy ? 'Saving…' : 'Save and continue'}
        </Button>
      </Form>

      <Note>
        Not you?{' '}
        <Button variant="link" onClick={signOut}>
          Sign out
        </Button>
      </Note>
    </AuthShell>
  );
}
