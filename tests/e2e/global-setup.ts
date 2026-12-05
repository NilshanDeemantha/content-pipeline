import { runSetup } from '../../scripts/setup';

export const API = 'http://localhost:4100/api/v1';
export const WEB = 'http://localhost:3200';
/** A test-only password for the throwaway e2e database. */
export const E2E_PASSWORD = 'E2e-test-password-1';
// Daniel keeps his temporary password so the first-sign-in flow can exercise it.
const KEEP_TEMPORARY = 'Daniel';

async function post(path: string, body: unknown, cookie?: string) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: WEB, ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path} → ${res.status}`);
  return res;
}

export default async function globalSetup() {
  const { accounts } = await runSetup({ dbUrl: './data/e2e.db', reset: true });
  const temporary: Record<string, string> = {};
  for (const a of accounts) {
    if (a.name === KEEP_TEMPORARY) {
      temporary[a.email] = a.temporaryPassword;
      continue;
    }
    const login = await post('/auth/login', { email: a.email, password: a.temporaryPassword });
    const cookie = (login.headers.getSetCookie() ?? []).map((c) => c.split(';')[0]).join('; ');
    await post(
      '/auth/change-password',
      {
        currentPassword: a.temporaryPassword,
        newPassword: E2E_PASSWORD,
        confirmPassword: E2E_PASSWORD,
      },
      cookie,
    );
  }
  // In memory only: test workers inherit the environment, nothing is written to disk.
  process.env.E2E_TEMPORARY = JSON.stringify(temporary);
}
