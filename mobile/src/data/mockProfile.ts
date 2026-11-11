// Mock data for the Me screen.
//
// Spots use the backend's Location JSON shape exactly (the same objects POST /location and
// POST /nearby return): { id, name, photoUri, hearts, submitter }. That is the `Hunt` type.
//
// The backend has NO endpoint yet for a user's posted spots or their full find history,
// so those lists are placeholders (see PLACEHOLDER_* below). lib/useProfile.ts is the only
// place that reads this file; swap it for real API calls there.

import type { Hunt } from '@/data/mockHunts';

export type ProfileSpot = Hunt & {
  // PLACEHOLDER: the Location JSON has no find count. Shown as "· 12 finds" when present.
  finds?: number;
};

// PLACEHOLDER: no endpoint lists the spots a user has posted (needs e.g. POST /profile
// returning Location[] where submitter = this user).
export const PLACEHOLDER_POSTED_SPOTS: ProfileSpot[] = [
  { id: 50, name: 'Hidden mural', photoUri: 'mock/hunt-mural.png', hearts: 168, submitter: 'you', finds: 12 },
  { id: 51, name: 'Shoreline trail', photoUri: 'mock/hunt-shoreline.jpg', hearts: 97, submitter: 'you', finds: 7 },
  { id: 52, name: 'Light House', photoUri: 'mock/hunt-lighthouse.jpg', hearts: 47, submitter: 'you', finds: 3 },
];

// PLACEHOLDER: no endpoint returns a user's full find history. POST /nearby only returns
// `completed` ids for spots inside the search radius. The server already has the data
// (User.trophyLocations()), it just isn't exposed.
export const PLACEHOLDER_FOUND_SPOTS: ProfileSpot[] = [
  { id: 60, name: 'Hidden mural', photoUri: 'mock/hunt-mural.png', hearts: 168, submitter: 'carmen', finds: 12 },
];
