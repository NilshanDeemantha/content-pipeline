'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Eye, EyeOff, Lock } from 'lucide-react';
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
import { ME_KEY, useRequireUser } from '@/lib/useRequireUser';

type Banner = { tone: 'err' | 'warn'; title: string; text: string; code: string };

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

export default function ChangePasswordPage() {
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
        { color: '#10B981', title: 'Signed in with temporary password', text: 'Done' },
        { color: '#A5B4FC', title: 'Choose your own password', text: 'You are here' },
        { color: '#64748B', title: 'Open the pipeline board', text: 'Next' },
      ]}
    >
      <div>
        <h1 style={{ margin: '0 0 4px', fontSize: 24, lineHeight: 1.25 }}>Set a new password</h1>
        <Muted>
          Signed in as {user.email}.
          {user.mustChangePassword ? ' You must do this before using the app.' : ''}
        </Muted>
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

      <form
        onSubmit={submit}
        noValidate
        style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
      >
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
            <IconButton
              type="button"
              style={{ position: 'absolute', right: 0 }}
              onClick={() => setShow(!show)}
              aria-label={show ? 'Hide passwords' : 'Show passwords'}
              aria-pressed={show}
            >
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </IconButton>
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
        <ul
          id="cp-rules"
          style={{
            listStyle: 'none',
            margin: 0,
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            fontSize: 13,
          }}
        >
          {checks.map((c) => (
            <li key={c.text} style={{ color: c.ok ? '#047857' : tried ? '#BE123C' : undefined }}>
              <span aria-hidden="true">{c.ok ? '✓' : tried ? '✕' : '•'}</span> {c.text}
              <span
                style={{
                  position: 'absolute',
                  width: 1,
                  height: 1,
                  overflow: 'hidden',
                  clip: 'rect(0 0 0 0)',
                }}
              >
                {c.ok ? ' (done)' : ' (not yet)'}
              </span>
            </li>
          ))}
        </ul>
        <Submit type="submit" disabled={busy}>
          {busy ? 'Saving…' : 'Save and continue'}
        </Submit>
      </form>

      <Muted style={{ fontSize: 13 }}>
        Not you?{' '}
        <button
          type="button"
          onClick={signOut}
          style={{
            border: 0,
            background: 'none',
            padding: 0,
            color: '#4F46E5',
            fontWeight: 600,
            cursor: 'pointer',
            textDecoration: 'underline',
            minHeight: 24,
          }}
        >
          Sign out
        </button>
      </Muted>
    </AuthShell>
  );
}
