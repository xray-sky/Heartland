import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError, NotFoundError, getHistory, getPostedSpots, type HistoryEntry, type Hunt, type Session } from '@/lib/api';
import { getSession } from '@/lib/session';

// A spot as a stamp in the Me stamp book. Posted spots carry hearts; finds carry the time
// the hunt took instead (/history has no heart counts).
export type ProfileSpot = Pick<Hunt, 'id' | 'name' | 'photoUri'> & {
  hearts?: number;
  // No endpoint returns how many players found a spot yet, so real spots leave this out.
  // Shown as "· 12 finds" when present.
  finds?: number;
  // Finds only: seconds the hunt took, shown as "Found in 2m 05s".
  elapsedSeconds?: number;
};

export type Profile = {
  username: string;
  // The user's posted spots with their real hearts.
  posted: (Hunt & { finds?: number })[];
  // Spots the user has found (/history rows with completed), most recently found first.
  found: ProfileSpot[];
  // Sum of hearts across the user's posted spots.
  totalHearts: number;
};

export type ProfileState =
  | { status: 'loading' }
  | { status: 'ready'; profile: Profile }
  // unauthorized: the session is missing or expired; the screen sends the user to Login.
  | { status: 'error'; message: string; unauthorized: boolean };

// The one place the Me screen gets its data.
export async function loadProfile(): Promise<Profile> {
  const session = getSession();
  if (session == null) {
    throw new ApiError('Sign in again to see your profile.', 401);
  }

  const [posted, history] = await Promise.all([getPostedSpots(session), loadHistory(session)]);
  const totalHearts = posted.reduce((sum, spot) => sum + spot.hearts, 0);

  // No "who am I" endpoint exists; the app keeps the username typed at login.
  return { username: session.username, posted, found: findsFrom(history), totalHearts };
}

// 404: the server doesn't have /history yet (the live one, until it's redeployed). That's
// "no finds yet", not an error.
async function loadHistory(session: Session): Promise<HistoryEntry[]> {
  try {
    return await getHistory(session);
  } catch (cause) {
    if (cause instanceof NotFoundError) {
      return [];
    }
    throw cause;
  }
}

// Completed hunts as stamps, most recently found first. /history is ordered by start time,
// so sort by end time here; a find without one goes last.
export function findsFrom(history: HistoryEntry[]): ProfileSpot[] {
  const endedAt = (entry: HistoryEntry) => (entry.endTime == null ? -Infinity : Date.parse(entry.endTime));
  return history
    .filter((entry) => entry.completed)
    .sort((a, b) => endedAt(b) - endedAt(a))
    .map((entry) => ({
      id: entry.locationId,
      name: entry.name,
      photoUri: entry.photoUri,
      elapsedSeconds: entry.elapsedSeconds,
    }));
}

function toErrorState(cause: unknown): ProfileState {
  if (cause instanceof ApiError && cause.status === 401) {
    return { status: 'error', message: 'Your session has expired.', unauthorized: true };
  }
  if (cause instanceof ApiError && cause.status === 0) {
    return { status: 'error', message: "Can't reach Heartland. Check your connection.", unauthorized: false };
  }
  return { status: 'error', message: "Couldn't load your stamp book.", unauthorized: false };
}

// Mounted Me screens, so other screens can ask them to reload.
const reloaders = new Set<() => void>();

// Call after something changes the user's spots (e.g. a successful post). A mounted Me screen
// reloads straight away; one that isn't mounted yet loads fresh data when it first opens.
export function refreshProfile(): void {
  reloaders.forEach((reload) => reload());
}

export function useProfile() {
  const [state, setState] = useState<ProfileState>({ status: 'loading' });
  // Only the newest request may update the screen; bumped on unmount to drop late replies.
  const latest = useRef(0);

  const load = useCallback(() => {
    const request = ++latest.current;
    loadProfile()
      .then((profile) => {
        if (request === latest.current) {
          setState({ status: 'ready', profile });
        }
      })
      .catch((cause: unknown) => {
        if (request !== latest.current) {
          return;
        }
        const next = toErrorState(cause);
        // A failed background refresh keeps the stamps already on screen, unless the session is gone.
        setState((previous) =>
          previous.status === 'ready' && next.status === 'error' && !next.unauthorized ? previous : next,
        );
      });
  }, []);

  // Tabs stay mounted, so load every time Me comes into focus, not just the first time.
  useFocusEffect(load);

  useEffect(() => {
    reloaders.add(load);
    return () => {
      reloaders.delete(load);
      latest.current++;
    };
  }, [load]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    load();
  }, [load]);

  // Known locally, so the title can show while the spots load.
  const username = getSession()?.username ?? '';

  return { state, username, retry };
}
