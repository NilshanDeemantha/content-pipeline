'use client';
import { Button } from '@/components/Button';
import { useRef } from 'react';
import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import { useSnackbar } from 'notistack';
import type {
  ActionBody,
  ActiveList,
  EditItemInput,
  ItemDetailDto,
  ItemDto,
  Page,
  UserDto,
} from '@upview/shared';
import { ApiError, apiFetch } from './api';
import { applyOptimistic, predictStatus } from './optimistic';

export const useItemDetail = (id: number | null) =>
  useQuery({
    queryKey: ['item', id],
    enabled: id !== null,
    queryFn: () => apiFetch<ItemDetailDto>(`/items/${id}`),
  });

export const useReviewers = () =>
  useQuery({
    queryKey: ['reviewers'],
    queryFn: () => apiFetch<{ id: number; name: string; role: string }[]>('/reviewers'),
    staleTime: 60_000,
  });

// ---------------------------------------------------------------- cache helpers

type Snapshot = [QueryKey, unknown][];

const mapActive = (qc: QueryClient, fn: (list: ItemDto[]) => ItemDto[]) =>
  qc.setQueryData<ActiveList>(['items', 'active'], (old) => old && { ...old, data: fn(old.data) });

const addPublished = (qc: QueryClient, item: ItemDto) =>
  qc.setQueryData<InfiniteData<Page<ItemDto>>>(
    ['items', 'published'],
    (old) =>
      old && {
        ...old,
        pages: old.pages.map((p, i) =>
          i === 0
            ? { ...p, data: [item, ...p.data], page: { ...p.page, total: p.page.total + 1 } }
            : p,
        ),
      },
  );

async function snapshotItems(qc: QueryClient): Promise<Snapshot> {
  await qc.cancelQueries({ queryKey: ['items'] });
  return qc.getQueriesData({ queryKey: ['items'] });
}
const restore = (qc: QueryClient, snap?: Snapshot) =>
  snap?.forEach(([key, data]) => qc.setQueryData(key, data));

// ---------------------------------------------------------------- error → toast

const FORBIDDEN_TEXT: Record<string, string> = {
  SELF_REVIEW: "You can't approve or review your own campaign",
  NOT_AUTHOR: 'Only the author can do that',
  NOT_LEAD: 'Only the Brand Lead can publish',
  NOT_REVIEWER: 'Only reviewers can review campaigns',
  NOT_CREATOR: 'Only creators can create campaigns',
};

export function errorMessage(e: unknown): { text: string; retry: boolean } {
  if (!(e instanceof ApiError)) return { text: 'Something went wrong', retry: true };
  const code = e.reason ?? e.code;
  switch (e.code) {
    case 'FORBIDDEN':
      return {
        text: `${FORBIDDEN_TEXT[e.reason ?? ''] ?? 'You are not allowed to do that'} (${code})`,
        retry: false,
      };
    case 'INVALID_TRANSITION':
      return { text: `That move isn't available from the current status (${code})`, retry: false };
    case 'INVALID_REVIEWER':
      return { text: `That person can't be the reviewer (${code})`, retry: false };
    case 'VALIDATION_FAILED':
      return {
        text: `${e.errors?.[0]?.message ?? 'Check the fields and try again'} (${code})`,
        retry: false,
      };
    case 'NETWORK':
      return { text: "Can't reach the server. Nothing was saved.", retry: true };
    case 'NOT_FOUND':
      return { text: `That campaign no longer exists (${code})`, retry: false };
    case 'RATE_LIMITED':
      return { text: `Too many requests, wait a moment (${code})`, retry: false };
    default:
      return { text: `Something went wrong on our side (${code})`, retry: true };
  }
}

/** One place for failure toasts: conflicts and sign-out are handled elsewhere; network/500 get Retry. */
function useReportError() {
  const { enqueueSnackbar, closeSnackbar } = useSnackbar();
  return (e: unknown, retry?: () => void) => {
    if (e instanceof ApiError && (e.code === 'VERSION_CONFLICT' || e.code === 'UNAUTHENTICATED'))
      return;
    const m = errorMessage(e);
    enqueueSnackbar(m.text, {
      variant: 'error',
      persist: m.retry && !!retry,
      action:
        m.retry && retry
          ? (key) => (
              <>
                <Button
                  variant="text"
                  size="sm"
                  onClick={() => {
                    closeSnackbar(key);
                    retry();
                  }}
                >
                  Retry
                </Button>
                <Button variant="text" size="sm" onClick={() => closeSnackbar(key)}>
                  Dismiss
                </Button>
              </>
            )
          : undefined,
    });
  };
}

// ---------------------------------------------------------------- mutations

const SUCCESS: Record<ActionBody['action'], (d: ItemDetailDto) => string> = {
  submit: (d) => `${d.code} submitted to ${d.reviewer?.name ?? 'reviewer'}`,
  approve: (d) => `${d.code} approved`,
  request_changes: (d) => `Changes requested on ${d.code}`,
  resubmit: (d) => `${d.code} resubmitted`,
  withdraw: (d) => `${d.code} withdrawn to Draft`,
  change_reviewer: (d) => `${d.code} reviewer changed to ${d.reviewer?.name ?? ''}`.trim(),
  publish: (d) => `${d.code} published`,
  delete: (d) => `${d.code} deleted`,
};

export type ActionVars = {
  item: Pick<ItemDto, 'id' | 'version' | 'status' | 'code'> & Partial<ItemDto>;
  body: ActionBody;
};

export function useItemAction() {
  const qc = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();
  const report = useReportError();
  const again = useRef<(v: ActionVars) => void>(() => undefined);

  const m = useMutation<ItemDetailDto, unknown, ActionVars, { snap: Snapshot }>({
    mutationKey: ['item-action'],
    mutationFn: ({ item, body }) =>
      apiFetch<ItemDetailDto>(`/items/${item.id}/actions`, { method: 'POST', body }),
    onMutate: async ({ item, body }) => {
      const snap = await snapshotItems(qc);
      const to = predictStatus(body.action);
      if (to === 'deleted') mapActive(qc, (l) => applyOptimistic(l, item.id, 'remove'));
      else if (to === 'published') {
        mapActive(qc, (l) => applyOptimistic(l, item.id, 'remove'));
        addPublished(qc, { ...(item as ItemDto), status: 'published', version: item.version + 1 });
      } else if (to)
        mapActive(qc, (l) =>
          applyOptimistic(l, item.id, { status: to, version: item.version + 1 }),
        );
      return { snap };
    },
    onError: (err, vars, ctx) => {
      restore(qc, ctx?.snap);
      // A conflict carries the latest item: put it in the detail cache so the drawer shows it.
      if (err instanceof ApiError && err.code === 'VERSION_CONFLICT' && err.current)
        qc.setQueryData(['item', vars.item.id], err.current);
      report(err, () => again.current(vars));
    },
    onSuccess: (detail, { body }) => {
      qc.setQueryData(['item', detail.id], detail);
      enqueueSnackbar(SUCCESS[body.action](detail), { variant: 'success' });
    },
    onSettled: (_d, _e, { item }) => {
      void qc.invalidateQueries({ queryKey: ['items'] });
      void qc.invalidateQueries({ queryKey: ['item', item.id] });
    },
  });
  again.current = (v) => m.mutate(v);
  return m;
}

export type EditVars = {
  item: Pick<ItemDto, 'id' | 'version' | 'code'>;
  fields: Omit<EditItemInput, 'expectedVersion'>;
  overwrite?: boolean;
};

export function useEditItem() {
  const qc = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();
  const report = useReportError();
  const again = useRef<(v: EditVars) => void>(() => undefined);

  const m = useMutation<ItemDto, unknown, EditVars, { snap: Snapshot }>({
    mutationKey: ['item-edit'],
    mutationFn: ({ item, fields }) =>
      apiFetch<ItemDto>(`/items/${item.id}`, {
        method: 'PATCH',
        body: { expectedVersion: item.version, ...fields },
      }),
    onMutate: async ({ item, fields }) => {
      const snap = await snapshotItems(qc);
      mapActive(qc, (l) =>
        applyOptimistic(l, item.id, {
          ...fields,
          ...(fields.assetUrls && { assetUrl: fields.assetUrls[0] ?? '' }),
          version: item.version + 1,
        }),
      );
      return { snap };
    },
    onError: (err, vars, ctx) => {
      restore(qc, ctx?.snap);
      if (err instanceof ApiError && err.code === 'VERSION_CONFLICT' && err.current)
        qc.setQueryData(['item', vars.item.id], err.current);
      report(err, () => again.current(vars));
    },
    onSuccess: (item) => enqueueSnackbar(`${item.code} saved`, { variant: 'success' }),
    onSettled: (_d, _e, { item }) => {
      void qc.invalidateQueries({ queryKey: ['items'] });
      void qc.invalidateQueries({ queryKey: ['item', item.id] });
    },
  });
  again.current = (v) => m.mutate(v);
  return m;
}

export type CreateVars = {
  title: string;
  description: string;
  assetUrls: string[];
  author: Pick<UserDto, 'id' | 'name'>;
};

/** Temporary cards use negative ids; the UI shows them as "Saving…" and does not open them. */
export function useCreateItem() {
  const qc = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();
  const report = useReportError();
  const again = useRef<(v: CreateVars) => void>(() => undefined);

  const m = useMutation<ItemDto, unknown, CreateVars, { snap: Snapshot }>({
    mutationKey: ['item-create'],
    mutationFn: ({ title, description, assetUrls }) =>
      apiFetch<ItemDto>('/items', { method: 'POST', body: { title, description, assetUrls } }),
    onMutate: async (v) => {
      const snap = await snapshotItems(qc);
      const now = new Date().toISOString();
      const temp: ItemDto = {
        id: -Date.now(),
        code: 'CMP-…',
        title: v.title,
        description: v.description,
        assetUrls: v.assetUrls,
        assetUrl: v.assetUrls[0] ?? '',
        status: 'draft',
        version: 1,
        revision: 1,
        author: v.author,
        reviewer: null,
        approvals: 0,
        changeRequests: 0,
        createdAt: now,
        updatedAt: now,
        allowedActions: [],
      };
      mapActive(qc, (l) => [temp, ...l]);
      return { snap };
    },
    onError: (err, v, ctx) => {
      restore(qc, ctx?.snap);
      report(err, () => again.current(v));
    },
    onSuccess: (item) => enqueueSnackbar(`${item.code} created as a draft`, { variant: 'success' }),
    onSettled: () => void qc.invalidateQueries({ queryKey: ['items'] }),
  });
  again.current = (v) => m.mutate(v);
  return m;
}

/** Ids of items with a request in flight, for the "Saving…" marker. */
export function usePendingIds(): Set<number> {
  const vars = useMutationState({
    filters: { status: 'pending' },
    select: (mu) => (mu.state.variables as { item?: { id: number } } | undefined)?.item?.id,
  });
  return new Set(vars.filter((v): v is number => typeof v === 'number'));
}
