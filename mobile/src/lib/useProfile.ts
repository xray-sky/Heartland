import { useEffect, useState } from 'react';

import { PLACEHOLDER_FOUND_SPOTS, PLACEHOLDER_POSTED_SPOTS, type ProfileSpot } from '@/data/mockProfile';
import { getSession } from '@/lib/session';

export type Profile = {
  username: string;
  posted: ProfileSpot[];
  found: ProfileSpot[];
  // Sum of hearts across the user's posted spots. Same as their score on the
  // "Most Hearted Locations" leaderboard (SUM(L.hearts) on the server).
  totalHearts: number;
};

// The one place the Me screen gets its data. Replace the placeholders with api.ts calls
// once the backend has endpoints for them (see data/mockProfile.ts).
export async function loadProfile(): Promise<Profile> {
  // No "who am I" endpoint exists; the app keeps the username typed at login.
  const username = getSession()?.username ?? 'Unknown user';
  const posted = PLACEHOLDER_POSTED_SPOTS;
  const found = PLACEHOLDER_FOUND_SPOTS;
  const totalHearts = posted.reduce((sum, spot) => sum + spot.hearts, 0);

  return { username, posted, found, totalHearts };
}

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadProfile()
      .then((next) => active && setProfile(next))
      .catch(() => active && setError('Could not load your profile.'));
    return () => {
      active = false;
    };
  }, []);

  return { profile, error };
}
