import { useCallback, useEffect, useState } from 'react';

import { PLACEHOLDER_FOUND_SPOTS, type ProfileSpot } from '@/data/mockProfile';
import { ApiError, getPostedSpots } from '@/lib/api';
import { getSession } from '@/lib/session';

export type Profile = {
  username: string;
  // Real: the user's posted spots with their real hearts (no find counts yet).
  posted: ProfileSpot[];
  // PLACEHOLDER: see data/mockProfile.ts.
  found: ProfileSpot[];
  // Real: sum of hearts across the user's posted spots.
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

  const posted = await getPostedSpots(session);
  const totalHearts = posted.reduce((sum, spot) => sum + spot.hearts, 0);

  // No "who am I" endpoint exists; the app keeps the username typed at login.
  return { username: session.username, posted, found: PLACEHOLDER_FOUND_SPOTS, totalHearts };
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

export function useProfile() {
  const [state, setState] = useState<ProfileState>({ status: 'loading' });
  // Bumped by retry() to run the load again.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    loadProfile()
      .then((profile) => active && setState({ status: 'ready', profile }))
      .catch((cause: unknown) => active && setState(toErrorState(cause)));
    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  // Known locally, so the title can show while the spots load.
  const username = getSession()?.username ?? '';

  return { state, username, retry };
}
