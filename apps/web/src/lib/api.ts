import type { ProblemCode, ReasonCode } from '@upview/shared';

export type ClientCode = ProblemCode | 'NETWORK';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ClientCode,
    readonly detail: string,
    readonly reason?: ReasonCode,
    readonly current?: unknown,
    readonly retryAfter?: number,
    readonly errors?: { path: string; message: string }[],
  ) {
    super(detail);
  }
}

let onUnauthenticated: (() => void) | null = null;
export function setOnUnauthenticated(fn: (() => void) | null) {
  onUnauthenticated = fn;
}

type Init = {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
  /** Sent as the raw request body with its own type (file uploads), instead of JSON. */
  file?: File;
  signal?: AbortSignal;
};

export async function apiFetch<T>(path: string, init: Init = {}): Promise<T> {
  const method = init.method ?? 'GET';
  // The API's CSRF check wants JSON on every change, so a body-less POST still sends {}.
  const sent = init.body ?? (method === 'GET' || init.file ? undefined : {});
  const headers: Record<string, string> = { accept: 'application/json' };
  if (sent !== undefined) headers['content-type'] = 'application/json';
  if (init.file) headers['content-type'] = init.file.type;
  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, {
      method,
      credentials: 'same-origin',
      headers,
      body: init.file ?? (sent === undefined ? undefined : JSON.stringify(sent)),
      signal: init.signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e;
    throw new ApiError(0, 'NETWORK', 'Cannot reach the server');
  }
  if (res.status === 204) return undefined as T;
  const body: unknown = await res.json().catch(() => null);
  if (res.ok) return body as T;

  const p = (body ?? {}) as Record<string, unknown>;
  const retry = Number(res.headers.get('retry-after'));
  const err = new ApiError(
    res.status,
    (typeof p.code === 'string' ? p.code : 'INTERNAL') as ProblemCode,
    typeof p.detail === 'string' ? p.detail : res.statusText,
    p.reason as ReasonCode | undefined,
    p.current,
    Number.isFinite(retry) && retry > 0 ? retry : undefined,
    p.errors as { path: string; message: string }[] | undefined,
  );
  if (err.code === 'UNAUTHENTICATED') onUnauthenticated?.();
  throw err;
}
