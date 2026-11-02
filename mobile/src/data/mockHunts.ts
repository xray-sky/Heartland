// Mock data shaped exactly like the backend's POST /nearby response.

export type Hunt = {
  id: number;
  // May be an empty string; show "Untitled spot" in the UI.
  name: string;
  // Relative path or URL from the server (see lib/huntPhoto.ts).
  photoUri: string;
  hearts: number;
  // Uploader's username.
  submitter: string;
  // Client-side extras: pending backend support, /nearby doesn't return these yet.
  // Only use them in the UI when present.
  distanceMiles?: number;
  radiusMiles?: number;
};

export type NearbyResponse = {
  count: number;
  locations: Hunt[];
  completed_count: number;
  // Ids of hunts this user has already found. They are still included in `locations`.
  completed: number[];
};

// Search radius the Discover map is drawn for.
export const MOCK_SEARCH_RADIUS_MILES = 5;

export const mockNearbyResponse: NearbyResponse = {
  count: 4,
  locations: [
    {
      id: 12,
      name: 'Light House',
      photoUri: 'mock/hunt-lighthouse.jpg',
      hearts: 9,
      submitter: 'alice',
      distanceMiles: 2.4,
      radiusMiles: 0.25,
    },
    {
      id: 17,
      name: 'Old oak',
      photoUri: 'mock/hunt-mural.png',
      hearts: 3,
      submitter: 'bob',
      distanceMiles: 3.1,
    },
    {
      id: 21,
      name: 'Hidden mural',
      photoUri: 'mock/hunt-mural.png',
      hearts: 5,
      submitter: 'carmen',
      distanceMiles: 1.2,
      radiusMiles: 0.1,
    },
    {
      id: 25,
      name: '',
      photoUri: 'mock/hunt-lighthouse.jpg',
      hearts: 0,
      submitter: 'dev',
      distanceMiles: 0.6,
    },
  ],
  completed_count: 1,
  completed: [25],
};

// The server doesn't filter out hunts the user has already completed yet, so do it here.
export function getVisibleHunts(response: NearbyResponse): Hunt[] {
  const completed = new Set(response.completed);
  return response.locations.filter((hunt) => !completed.has(hunt.id));
}

export function huntDisplayName(hunt: Hunt): string {
  return hunt.name.trim() === '' ? 'Untitled spot' : hunt.name;
}
