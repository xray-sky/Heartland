import type { Hunt } from '@/lib/api';

// The hunt this app started with /begin and hasn't verified or abandoned yet. The server
// tracks this too, but its "already hunting" reply names the hunt you asked for, not the one
// you're on, so the app remembers it to offer "Resume". Memory only, like the session.
let active: Hunt | null = null;

// Every hunt started since sign-in, so Active Hunt and Found It can still show it after
// /nearby moves on (a refresh elsewhere, or a hunt that's now outside the radius).
const started = new Map<number, Hunt>();

export function setActiveHunt(hunt: Hunt): void {
  active = hunt;
  started.set(hunt.id, hunt);
}

export function getActiveHunt(): Hunt | null {
  return active;
}

// After /verify or /abandon.
export function clearActiveHunt(): void {
  active = null;
}

export function findStartedHunt(id: string | undefined): Hunt | undefined {
  return [...started.values()].find((hunt) => String(hunt.id) === id);
}

// On sign-out.
export function resetHunts(): void {
  active = null;
  started.clear();
}
