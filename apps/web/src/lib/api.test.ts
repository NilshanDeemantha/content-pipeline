import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiFetch, setOnUnauthenticated } from './api';

const problem = (status: number, body: Record<string, unknown>, headers: HeadersInit = {}) =>
  new Response(JSON.stringify({ type: '/p', title: 't', status, detail: 'd', ...body }), {
    status,
    headers: { 'content-type': 'application/problem+json', ...headers },
  });

afterEach(() => {
  vi.unstubAllGlobals();
  setOnUnauthenticated(null);
});

describe('apiFetch', () => {
  it('sends a JSON body on a body-less POST so the CSRF check accepts it', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    await apiFetch('/users/2/deactivate', { method: 'POST' });
    const [, init] = fetch.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)['content-type']).toBe('application/json');
    expect(init.body).toBe('{}');
  });
  it('turns a problem body into an ApiError with its code', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(problem(403, { code: 'FORBIDDEN', reason: 'NOT_LEAD' })),
    );
    await expect(apiFetch('/users')).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
      reason: 'NOT_LEAD',
    });
  });
  it('keeps the current item on a 409', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(problem(409, { code: 'VERSION_CONFLICT', current: { id: 1 } })),
    );
    const err = await apiFetch('/items/1').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).current).toEqual({ id: 1 });
  });
  it('reports Retry-After on a 429', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(problem(429, { code: 'RATE_LIMITED' }, { 'retry-after': '30' })),
    );
    await expect(apiFetch('/auth/login')).rejects.toMatchObject({
      code: 'RATE_LIMITED',
      retryAfter: 30,
    });
  });
  it('maps a network failure to code NETWORK', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(apiFetch('/auth/me')).rejects.toMatchObject({ code: 'NETWORK', status: 0 });
  });
  it('calls onUnauthenticated once on UNAUTHENTICATED but not on INVALID_CREDENTIALS', async () => {
    const cb = vi.fn();
    setOnUnauthenticated(cb);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(problem(401, { code: 'INVALID_CREDENTIALS' })),
    );
    await apiFetch('/auth/login').catch(() => undefined);
    expect(cb).not.toHaveBeenCalled();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(problem(401, { code: 'UNAUTHENTICATED' })));
    await apiFetch('/auth/me').catch(() => undefined);
    expect(cb).toHaveBeenCalledTimes(1);
  });
  it('sends JSON with same-origin credentials on writes', async () => {
    const f = vi.fn().mockResolvedValue(new Response('{"ok":true}', { status: 200 }));
    vi.stubGlobal('fetch', f);
    await apiFetch('/auth/login', { method: 'POST', body: { a: 1 } });
    const [url, init] = f.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/v1/auth/login');
    expect(init.credentials).toBe('same-origin');
    expect(init.body).toBe('{"a":1}');
    expect((init.headers as Record<string, string>)['content-type']).toBe('application/json');
  });
  it('returns undefined for 204', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    await expect(apiFetch('/auth/logout', { method: 'POST', body: {} })).resolves.toBeUndefined();
  });
});
