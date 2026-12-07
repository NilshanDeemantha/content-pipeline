// Carries "you were signed out mid-session" from the 401 handler to the login page, once.
const KEY = 'upview.signedOut';

export function markSignedOut(): void {
  try {
    sessionStorage.setItem(KEY, '1');
  } catch {
    // storage unavailable (private mode): the redirect still happens, just without the note
  }
}

/** True once after markSignedOut(), then cleared. */
export function takeSignedOut(): boolean {
  try {
    const was = sessionStorage.getItem(KEY) === '1';
    sessionStorage.removeItem(KEY);
    return was;
  } catch {
    return false;
  }
}
