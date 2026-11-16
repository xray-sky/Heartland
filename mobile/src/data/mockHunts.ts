// Mock data shaped exactly like the backend's POST /nearby response.

import type { Hunt, NearbyResponse } from '@/lib/api';

// The types live in lib/api.ts; re-exported so existing imports keep working.
export type { Hunt, NearbyResponse };

let currentNearbyResponse: NearbyResponse | null = null;

export function setNearbyResponse(response: NearbyResponse | null): void {
  currentNearbyResponse = response;
}

export function getNearbyResponse(): NearbyResponse | null {
  return currentNearbyResponse;
}

// Every hunt is distinct and has its own photo. One (West Point Light) is already completed.
export const mockNearbyResponse: NearbyResponse = {
  count: 4,
  locations: [
    {
      id: 31,
      name: 'Down under',
      photoUri: 'mock/hunt-bridge.jpg',
      hearts: 128,
      submitter: 'maya_r',
      distanceMiles: 1.2,
    },
    {
      id: 34,
      name: 'Lighthouse (Discovery Park)',
      photoUri: 'mock/hunt-lighthouse-park.png',
      hearts: 354,
      submitter: 'roka_n',
      distanceMiles: 4.2,
      radiusMiles: 0.25,
    },
    {
      id: 21,
      name: 'Hidden mural',
      photoUri: 'mock/hunt-mural.png',
      hearts: 42,
      submitter: 'carmen',
      distanceMiles: 0.9,
      radiusMiles: 0.1,
    },
    {
      id: 12,
      name: 'West Point Light',
      photoUri: 'mock/hunt-lighthouse.jpg',
      hearts: 9,
      submitter: 'alice',
      distanceMiles: 2.4,
    },
  ],
  completed_count: 1,
  completed: [12],
};

// The server doesn't filter out hunts the user has already completed yet, so do it here.
export function getVisibleHunts(response: NearbyResponse): Hunt[] {
  const completed = new Set(response.completed);
  return response.locations.filter((hunt) => !completed.has(hunt.id));
}

export function huntDisplayName(hunt: Hunt): string {
  return hunt.name.trim() === '' ? 'Untitled spot' : hunt.name;
}

// Looks a hunt up by the id from a route param. Completed hunts are included.
export function findHunt(id: string | undefined): Hunt | undefined {
  const response = getNearbyResponse() ?? mockNearbyResponse;
  return response.locations.find((hunt) => String(hunt.id) === id);
}
