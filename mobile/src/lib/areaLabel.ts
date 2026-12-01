import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';

import type { Coords } from '@/lib/activeHunt';

// Shown when there's no usable place name.
export const FALLBACK_AREA = 'Your location';
// Shown when location access is denied.
export const LOCATION_OFF = 'Location off';
// Re-label only after moving this far (m), so the banner doesn't flicker as GPS drifts.
export const AREA_UPDATE_METERS = 200;

type Address = Pick<Location.LocationGeocodedAddress, 'district' | 'city'>;

function clean(text: string | null | undefined): string {
  return text?.trim() ?? '';
}

// Short label for the location banner: "University District, Seattle" (neighbourhood or
// district plus city), else the city, else the district on its own, else "Your location".
export function formatAreaLabel(address: Address | null | undefined): string {
  const district = clean(address?.district);
  const city = clean(address?.city);
  if (district !== '' && city !== '' && district.toLowerCase() !== city.toLowerCase()) {
    return `${district}, ${city}`;
  }
  if (city !== '') {
    return city;
  }
  return district !== '' ? district : FALLBACK_AREA;
}

// Great-circle distance in metres (haversine). Plenty accurate at banner scale.
export function distanceMeters(a: Coords, b: Coords): number {
  const earthRadius = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.min(1, Math.sqrt(h)));
}

async function lookUpArea(coords: Coords): Promise<string> {
  try {
    const [address] = await Location.reverseGeocodeAsync(coords);
    return formatAreaLabel(address);
  } catch {
    // Offline, rate-limited, or no geocoder on the device.
    return FALLBACK_AREA;
  }
}

// The banner's label for where the player is now. Starts from `coords`, the position the
// screen already has (so location isn't asked for twice), then re-labels only when the player
// moves more than AREA_UPDATE_METERS. Returns null while the first lookup is running.
export function useAreaLabel(coords: Coords | null, denied: boolean): string | null {
  const [label, setLabel] = useState<string | null>(null);
  // Where the current label was looked up.
  const labelledAt = useRef<Coords | null>(null);
  const latitude = coords?.latitude;
  const longitude = coords?.longitude;

  useEffect(() => {
    if (latitude == null || longitude == null) {
      return;
    }
    let active = true;
    let subscription: Location.LocationSubscription | null = null;

    const relabel = async (at: Coords) => {
      labelledAt.current = at;
      const next = await lookUpArea(at);
      if (active) {
        setLabel(next);
      }
    };

    const last = labelledAt.current;
    const start = { latitude, longitude };
    if (last == null || distanceMeters(last, start) > AREA_UPDATE_METERS) {
      void relabel(start);
    }

    // Permission is already granted (we have a position), so this doesn't prompt again.
    // If watching isn't available (it can throw as well as reject), keep the label we have.
    const onMove = (position: Location.LocationObject) => {
      const here = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      const from = labelledAt.current;
      if (from == null || distanceMeters(from, here) > AREA_UPDATE_METERS) {
        void relabel(here);
      }
    };
    try {
      Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, distanceInterval: AREA_UPDATE_METERS }, onMove)
        .then((watch) => {
          if (active) {
            subscription = watch;
          } else {
            watch.remove();
          }
        })
        .catch(() => {});
    } catch {
      // No updates.
    }

    return () => {
      active = false;
      subscription?.remove();
    };
  }, [latitude, longitude]);

  if (denied) {
    return LOCATION_OFF;
  }
  return label;
}
