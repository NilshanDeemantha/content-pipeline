'use client';
import { useState } from 'react';
import Button from '@mui/material/Button';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSnackbar } from 'notistack';
import type { UserDto } from '@upview/shared';
import { Header } from '@/components/Header';
import { UsersTable } from '@/components/UsersTable';
import { AddUserDialog } from '@/components/dialogs/AddUserDialog';
import { ConfirmDialog } from '@/components/dialogs/Dialogs';
import { TempPasswordDialog } from '@/components/dialogs/TempPasswordDialog';
import { apiFetch } from '@/lib/api';
import { useRequireUser } from '@/lib/useRequireUser';

const FILTERS = ['All', 'Creators', 'Reviewers', 'Deactivated'] as const;
type Filter = (typeof FILTERS)[number];
const KEY = ['users'];
type Issued = { user: UserDto; temporaryPassword: string };

export default function UsersPage() {
  const me = useRequireUser();
  const qc = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();
  const [filter, setFilter] = useState<Filter>('All');
  const [adding, setAdding] = useState(false);
  const [confirm, setConfirm] = useState<null | { kind: 'reset' | 'deactivate'; user: UserDto }>(
    null,
  );
  const [shown, setShown] = useState<null | { name: string; email: string; password: string }>(
    null,
  );

  const users = useQuery({
    queryKey: KEY,
    queryFn: () => apiFetch<UserDto[]>('/users'),
    enabled: me?.role === 'lead',
  });
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  const reveal = (r: Issued) =>
    setShown({ name: r.user.name, email: r.user.email, password: r.temporaryPassword });
  const fail = () => enqueueSnackbar('That did not work. Try again.', { variant: 'error' });

  const create = useMutation({
    mutationFn: (b: { name: string; email: string; role: 'creator' | 'reviewer' }) =>
      apiFetch<Issued>('/users', { method: 'POST', body: b }),
    onSuccess: (r) => {
      setAdding(false);
      reveal(r);
      void refresh();
    },
  });
  const reset = useMutation({
    mutationFn: (u: UserDto) =>
      apiFetch<Issued>(`/users/${u.id}/reset-password`, { method: 'POST' }),
    onSuccess: (r) => {
      reveal(r);
      void refresh();
    },
    onError: fail,
  });
  const deactivate = useMutation({
    mutationFn: (u: UserDto) => apiFetch<UserDto>(`/users/${u.id}/deactivate`, { method: 'POST' }),
    onSuccess: (u) => {
      enqueueSnackbar(`${u.name} deactivated`, { variant: 'success' });
      void refresh();
    },
    onError: fail,
  });

  if (!me) return null;
  if (me.role !== 'lead') {
    return (
      <>
        <Header user={me} />
        <main style={{ padding: 48, textAlign: 'center' }}>
          <h1>403: Not allowed</h1>
          <p>Only the Brand Lead can manage users.</p>
          <a href="/board">Back to the board</a>
        </main>
      </>
    );
  }

  const shownUsers = (users.data ?? []).filter((u) =>
    filter === 'Deactivated'
      ? u.status === 'deactivated'
      : u.status !== 'deactivated' &&
        (filter === 'All' || u.role === (filter === 'Creators' ? 'creator' : 'reviewer')),
  );

  return (
    <>
      <Header user={me} />
      <main style={{ maxWidth: 1100, margin: '0 auto', padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <h1 style={{ margin: 0, flex: 1 }}>Users</h1>
          <Button variant="contained" onClick={() => setAdding(true)}>
            Add user
          </Button>
        </div>
        <div
          role="group"
          aria-label="Filter users"
          style={{ display: 'flex', gap: 8, margin: '16px 0' }}
        >
          {FILTERS.map((f) => (
            <Button
              key={f}
              size="small"
              variant={f === filter ? 'contained' : 'outlined'}
              aria-pressed={f === filter}
              onClick={() => setFilter(f)}
            >
              {f}
            </Button>
          ))}
        </div>
        {users.isError ? (
          <p role="alert">Couldn’t load users. Refresh to try again.</p>
        ) : (
          <UsersTable
            users={shownUsers}
            meId={me.id}
            onReset={(u) => setConfirm({ kind: 'reset', user: u })}
            onDeactivate={(u) => setConfirm({ kind: 'deactivate', user: u })}
          />
        )}
      </main>

      <AddUserDialog
        open={adding}
        onClose={() => setAdding(false)}
        onCreate={async (b) => void (await create.mutateAsync(b))}
      />
      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={
          confirm?.kind === 'reset'
            ? `Reset ${confirm.user.name}'s password?`
            : `Deactivate ${confirm?.user.name}?`
        }
        confirmLabel={confirm?.kind === 'reset' ? 'Reset password' : 'Deactivate'}
        danger
        onConfirm={() => {
          if (confirm?.kind === 'reset') reset.mutate(confirm.user);
          else if (confirm) deactivate.mutate(confirm.user);
          setConfirm(null);
        }}
      >
        {confirm?.kind === 'reset'
          ? 'They are signed out everywhere and must choose a new password with the temporary one you will see next.'
          : 'They are signed out and can no longer sign in. Their campaigns stay.'}
      </ConfirmDialog>
      <TempPasswordDialog data={shown} onClose={() => setShown(null)} />
    </>
  );
}
