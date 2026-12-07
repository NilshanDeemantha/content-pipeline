'use client';
import { Button } from '@/components/Button';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSnackbar } from 'notistack';
import type { UserDto } from '@upview/shared';
import { AddUserDialog } from '@/components/AddUserDialog';
import { AppHeader } from '@/components/AppHeader';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ErrorPage } from '@/components/ErrorPage';
import { TempPasswordDialog } from '@/components/TempPasswordDialog';
import { UsersTable } from '@/components/UsersTable';
import { apiFetch } from '@/lib/api';
import { useRequireUser } from '@/lib/useRequireUser';
import { Filters, LoadError, Main, Title, TitleRow } from './styles';

const FILTERS = ['All', 'Creators', 'Reviewers', 'Deactivated'] as const;
type Filter = (typeof FILTERS)[number];
const KEY = ['users'];
type Issued = { user: UserDto; temporaryPassword: string };

export function UsersScreen() {
  const me = useRequireUser();
  const qc = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();
  const [filter, setFilter] = useState<Filter>('All');
  const [adding, setAdding] = useState(false);
  const [confirm, setConfirm] = useState<UserDto | null>(null);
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
        <AppHeader user={me} />
        <ErrorPage kind={403} />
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
      <AppHeader user={me} />
      <Main>
        <TitleRow>
          <Title>Users</Title>
          <Button variant="primary" onClick={() => setAdding(true)}>
            Add user
          </Button>
        </TitleRow>
        <Filters role="group" aria-label="Filter users">
          {FILTERS.map((f) => (
            <Button
              key={f}
              size="sm"
              variant="pill"
              selected={f === filter}
              aria-pressed={f === filter}
              onClick={() => setFilter(f)}
            >
              {f}
            </Button>
          ))}
        </Filters>
        {users.isError ? (
          <LoadError role="alert">Couldn’t load users. Refresh to try again.</LoadError>
        ) : (
          <UsersTable users={shownUsers} meId={me.id} onDeactivate={setConfirm} />
        )}
      </Main>

      <AddUserDialog
        open={adding}
        onClose={() => setAdding(false)}
        onCreate={async (b) => void (await create.mutateAsync(b))}
      />
      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={`Deactivate ${confirm?.name}?`}
        confirmLabel="Deactivate"
        danger
        onConfirm={() => {
          if (confirm) deactivate.mutate(confirm);
          setConfirm(null);
        }}
      >
        They are signed out and can no longer sign in. Their campaigns stay.
      </ConfirmDialog>
      <TempPasswordDialog data={shown} onClose={() => setShown(null)} />
    </>
  );
}
