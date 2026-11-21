import { router } from 'expo-router';

import { ApiError } from '@/lib/api';
import { clearSession } from '@/lib/session';

// Drops the session and goes back to Login, e.g. when the server says it has expired.
export function redirectToLogin(): void {
  clearSession();
  router.replace('/login');
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

// The one place a 401 (missing or expired session) is handled. Call it first in any catch
// block around a signed-in API call:
//
//   catch (caught) {
//     if (handleUnauthorized(caught)) return;
//     ...show the error...
//   }
//
// Returns true (and sends the player to Login) for a 401; false for anything else.
// Don't use it for /login or /join, where a 401 just means a wrong password.
export function handleUnauthorized(error: unknown): boolean {
  if (!isUnauthorized(error)) {
    return false;
  }
  redirectToLogin();
  return true;
}
