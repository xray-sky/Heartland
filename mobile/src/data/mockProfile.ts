// Placeholder data for the parts of the Me screen the backend can't serve yet.
//
// Spots use the backend's Location JSON shape exactly: { id, name, photoUri, hearts, submitter }
// (the `Hunt` type). "Your Spots" is real data now (api.ts getPostedSpots); only "Your Finds"
// is still a placeholder. lib/useProfile.ts is the only place that reads this file.

import type { Hunt } from '@/data/mockHunts';

export type ProfileSpot = Hunt & {
  // PLACEHOLDER: no endpoint returns how many players found a spot, so real spots leave this
  // out. Shown as "· 12 finds" when present.
  finds?: number;
};

// PLACEHOLDER: no endpoint returns a user's full find history. POST /nearby only returns
// `completed` ids for spots inside the search radius. The server already has the data
// (User.trophyLocations()), it just isn't exposed.
export const PLACEHOLDER_FOUND_SPOTS: ProfileSpot[] = [
  { id: 60, name: 'Hidden mural', photoUri: 'mock/hunt-mural.png', hearts: 168, submitter: 'carmen', finds: 12 },
];
