import type { Hunt } from '@/lib/api';

// Where the player was when they started a hunt. Active Hunt draws its search circle around it.
export type Coords = { latitude: number; longitude: number };

// The hunt this app started with /begin and hasn't verified or abandoned yet. The server
// tracks this too, but its "already hunting" reply names the hunt you asked for, not the one
// you're on, so the app remembers it to offer "Resume". Memory only, like the session.
let active: Hunt | null = null;

// Every hunt started since sign-in, so Active Hunt and Found It can still show it after
// /nearby moves on (a refresh elsewhere, or a hunt that's now outside the radius).
const started = new Map<number, Hunt>();

// Start position of each hunt started since sign-in, so Resume can redraw the same circle.
const startLocations = new Map<number, Coords>();

export function setActiveHunt(hunt: Hunt, startLocation?: Coords): void {
  active = hunt;
  started.set(hunt.id, hunt);
  if (startLocation != null) {
    startLocations.set(hunt.id, startLocation);
  }
}

export function getStartLocation(id: number): Coords | null {
  return startLocations.get(id) ?? null;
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
  startLocations.clear();
}
