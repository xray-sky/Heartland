import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';

import type { Coords } from '@/lib/activeHunt';
import { ApiError, getNearby, type NearbyResponse } from '@/lib/api';
import { handleUnauthorized } from '@/lib/authRedirect';
import { getSession } from '@/lib/session';
import { setNearbyResponse } from '@/data/mockHunts';

export const NEARBY_RADIUS_METERS = 1609.34;

export function useNearbyHunts() {
  const [response, setResponse] = useState<NearbyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Where the hunts were loaded from, for the location banner (so it needn't ask again).
  const [coords, setCoords] = useState<Coords | null>(null);
  const [locationDenied, setLocationDenied] = useState(false);

  const refresh = useCallback(async () => {
    const session = getSession();
    if (session == null) {
      setError('Sign in again to load nearby hunts.');
      setLoading(false);
      return;
    }

    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== 'granted') {
      setLocationDenied(true);
      setError('Location access is needed to show nearby hunts.');
      setLoading(false);
      return;
    }

    try {
      const position = await Location.getCurrentPositionAsync({});
      setLocationDenied(false);
      setCoords({ latitude: position.coords.latitude, longitude: position.coords.longitude });
      const next = await getNearby(
        session,
        position.coords.latitude,
        position.coords.longitude,
        NEARBY_RADIUS_METERS,
      );
      setNearbyResponse(next);
      setResponse(next);
      setError(null);
    } catch (caught) {
      if (handleUnauthorized(caught)) {
        return;
      }
      setError(
        caught instanceof ApiError ? caught.message : 'Could not load nearby hunts.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { response, loading, error, refresh, coords, locationDenied };
}
