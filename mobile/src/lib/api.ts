import { File } from 'expo-file-system';

export const API_BASE_URL = 'http://heartland-env.eba-2ajphcdc.us-east-2.elasticbeanstalk.com';

export type Session = {
  username: string;
  sessionId: string;
  expires: string;
};

type SessionResponse = {
  session_id?: unknown;
  expires?: unknown;
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function authenticate(path: '/login' | '/join', username: string, password: string): Promise<Session> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
  } catch {
    throw new ApiError('Unable to connect to the Heartland server.', 0);
  }

  let body: SessionResponse & { message?: unknown } = {};
  try {
    body = (await response.json()) as SessionResponse & { message?: unknown };
  } catch {
    if (response.ok) {
      throw new ApiError('The server returned an invalid response.', response.status);
    }
  }

  if (!response.ok) {
    const message = typeof body.message === 'string' ? body.message : 'Authentication failed.';
    throw new ApiError(message, response.status);
  }

  if (typeof body.session_id !== 'string' || typeof body.expires !== 'string') {
    throw new ApiError('The server returned an invalid session.', response.status);
  }

  return { username, sessionId: body.session_id, expires: body.expires };
}

export function login(username: string, password: string): Promise<Session> {
  return authenticate('/login', username, password);
}

export function createAccount(username: string, password: string): Promise<Session> {
  return authenticate('/join', username, password);
}

export type BeginResponse = {
  start_time: string;
};

export async function beginHunt(session: Session, locationId: number): Promise<BeginResponse> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/begin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: session.sessionId,
        location_id: locationId,
      }),
    });
  } catch {
    throw new ApiError('Unable to connect to the Heartland server.', 0);
  }
  let body: (BeginResponse & { message?: unknown }) | null = null;
  try {
    body = (await response.json()) as BeginResponse & { message?: unknown };
  } catch {
    if (response.ok) {
      throw new ApiError('The server returned an invalid response.', response.status);
    }
  }

  if (!response.ok) {
    const message = typeof body?.message === 'string' ? body.message : 'Could not start the hunt.';
    throw new ApiError(message, response.status);
  }

  return body ?? { start_time: '' };
}

export type AbandonResponse = {
  end_time: string;
  elapsed_time: number;
};

export async function abandonHunt(session: Session): Promise<AbandonResponse> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/abandon`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: session.sessionId,
      }),
    });
  } catch {
    throw new ApiError('Unable to connect to the Heartland server.', 0);
  }

  let body: (AbandonResponse & { message?: unknown }) | null = null;
  try {
    body = (await response.json()) as AbandonResponse & { message?: unknown };
  } catch {
    if (response.ok) {
      throw new ApiError('The server returned an invalid response.', response.status);
    }
  }

  if (!response.ok) {
    const message = typeof body?.message === 'string' ? body.message : 'Could not abandon the hunt.';
    throw new ApiError(message, response.status);
  }

  return body ?? { end_time: '', elapsed_time: 0 };
}

export async function verifyHunt(session: Session, latitude: number, longitude: number): Promise<void> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: session.sessionId,
        latitude,
        longitude,
      }),
    });
  } catch {
    throw new ApiError('Unable to connect to the Heartland server.', 0);
  }

  let body: { message?: unknown; hint?: unknown } | null = null;
  try {
    body = (await response.json()) as { message?: unknown; hint?: unknown };
  } catch {
    if (response.ok) {
      throw new ApiError('The server returned an invalid response.', response.status);
    }
  }

  if (!response.ok) {
    const message = typeof body?.hint === 'string'
      ? body.hint
      : typeof body?.message === 'string'
        ? body.message
        : 'Could not verify this location.';
    throw new ApiError(message, response.status);
  }
}

// POST /logout { session_id } → 200 {}. The server deletes all of this user's sessions.
export async function logout(session: Session): Promise<void> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: session.sessionId }),
    });
  } catch {
    throw new ApiError('Unable to connect to the Heartland server.', 0);
  }

  if (!response.ok) {
    throw new ApiError('Could not log out on the server.', response.status);
  }
}

export async function submitSpot(session: Session, photoUri: string): Promise<void> {
  const form = new FormData();
  form.append('body', JSON.stringify({ session_id: session.sessionId }));
  form.append('bitmap', new File(photoUri), 'spot.jpg');

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/submit`, {
      method: 'POST',
      body: form,
    });
  } catch {
    throw new ApiError('Unable to connect to the Heartland server.', 0);
  }

  let body: { message?: unknown } | null = null;
  try {
    body = (await response.json()) as { message?: unknown };
  } catch {
    if (response.ok) {
      throw new ApiError('The server returned an invalid response.', response.status);
    }
  }

  if (!response.ok) {
    const message = typeof body?.message === 'string' ? body.message : 'Could not post this spot.';
    throw new ApiError(message, response.status);
  }
}

export type NearbyResponse = {
  count: number;
  locations: {
    id: number;
    name: string;
    photoUri: string;
    hearts: number;
    submitter: string;
    latitude?: number;
    longitude?: number;
    moderated?: boolean;
  }[];
  completed_count: number;
  completed: number[];
};

export async function getNearby(
  session: Session,
  latitude: number,
  longitude: number,
  radius: number,
): Promise<NearbyResponse> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/nearby`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: session.sessionId,
        latitude,
        longitude,
        radius,
      }),
    });
  } catch {
    throw new ApiError('Unable to connect to the Heartland server.', 0);
  }

  let body: (NearbyResponse & { message?: unknown }) | null = null;
  try {
    body = (await response.json()) as NearbyResponse & { message?: unknown };
  } catch {
    if (response.ok) {
      throw new ApiError('The server returned an invalid response.', response.status);
    }
  }

  if (!response.ok) {
    const message = typeof body?.message === 'string' ? body.message : 'Could not load nearby hunts.';
    throw new ApiError(message, response.status);
  }

  if (
    !body ||
    typeof body.count !== 'number' ||
    !Array.isArray(body.locations) ||
    typeof body.completed_count !== 'number' ||
    !Array.isArray(body.completed)
  ) {
    throw new ApiError('The server returned an invalid nearby-hunts response.', response.status);
  }

  console.log(body);

  return body;
}

export type LeaderboardEntry = {
  key: string;
  value: number;
  id?: number;
  name?: string;
  photoUri?: string;
  hearts?: number;
  submitter?: string;
};

export type LeaderboardBoard = 'Most Hearted Locations' | 'Most Successful Hunters';

type LeaderboardResponse = {
  leaders?: unknown;
};

export async function getLeaderboard(
  session: Session,
  boardName: LeaderboardBoard,
  limit = 10,
): Promise<LeaderboardEntry[]> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/leaderboard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: session.sessionId,
        board_name: boardName,
        limit: String(limit),
      }),
    });
  } catch {
    throw new ApiError('Unable to connect to the Heartland server.', 0);
  }

  let body: (LeaderboardResponse & { message?: unknown }) | null = null;
  try {
    body = (await response.json()) as LeaderboardResponse & { message?: unknown };
  } catch {
    if (response.ok) {
      throw new ApiError('The server returned an invalid response.', response.status);
    }
  }

  if (!response.ok) {
    const message = typeof body?.message === 'string' ? body.message : 'Could not load the leaderboard.';
    throw new ApiError(message, response.status);
  }

  if (!body || body.leaders == null) {
    throw new ApiError('The server returned an invalid leaderboard response.', response.status);
  }

  if (
    typeof body.leaders === 'object' &&
    !Array.isArray(body.leaders) &&
    body.leaders !== null
  ) {
    const leaders = Object.entries(body.leaders).map(([key, rawValue]) => {
      const value = typeof rawValue === 'number' ? rawValue : Number(rawValue);
      return { key, value };
    });
    if (leaders.every((leader) => Number.isFinite(leader.value))) {
      return leaders;
    }
  }

  if (!Array.isArray(body.leaders)) {
    throw new ApiError(
      `The server returned an invalid leaderboard response: ${JSON.stringify(body)}`,
      response.status,
    );
  }

  const leaders: LeaderboardEntry[] = [];
  for (const rawLeader of body.leaders) {
    if (typeof rawLeader === 'object' && rawLeader !== null && !Array.isArray(rawLeader)) {
      const record = rawLeader as Record<string, unknown>;
      const locationId = typeof record.id === 'number' ? record.id : Number(record.id);
      const locationName = typeof record.name === 'string' ? record.name : '';
      const locationHearts = typeof record.hearts === 'number' ? record.hearts : Number(record.hearts);
      const photoUri =
        typeof record.photoUri === 'string'
          ? record.photoUri
          : typeof record.photo_uri === 'string'
            ? record.photo_uri
            : typeof record.photoUrl === 'string'
              ? record.photoUrl
              : undefined;
      if (Number.isFinite(locationId) && Number.isFinite(locationHearts) && 'id' in record && 'hearts' in record) {
        leaders.push({
          key: locationName.trim() === '' ? 'Untitled spot' : locationName,
          value: locationHearts,
          id: locationId,
          name: locationName,
          photoUri,
          hearts: locationHearts,
          submitter: typeof record.submitter === 'string' ? record.submitter : undefined,
        });
        continue;
      }
      const name =
        typeof record.username === 'string'
          ? record.username
          : typeof record.key === 'string'
            ? record.key
            : typeof record.name === 'string'
              ? record.name
              : null;
      const rawValue = record.score ?? record.value ?? record.rank ?? record.total_hearts ?? record.total_found;
      const value =
        typeof rawValue === 'number' ? rawValue : typeof rawValue === 'string' ? Number(rawValue) : Number.NaN;

      if (name != null && Number.isFinite(value)) {
        leaders.push({ key: name, value });
        continue;
      }

      const entries = Object.entries(record);
      if (entries.length === 1 && typeof entries[0][1] === 'number' && Number.isFinite(entries[0][1])) {
        leaders.push({ key: entries[0][0], value: entries[0][1] });
        continue;
      }
      const stringEntry = entries.find(([, entryValue]) => typeof entryValue === 'string');
      const numberEntry = entries.find(([, entryValue]) => {
        const number = typeof entryValue === 'number' ? entryValue : Number(entryValue);
        return Number.isFinite(number);
      });
      if (stringEntry != null && numberEntry != null) {
        const number = typeof numberEntry[1] === 'number' ? numberEntry[1] : Number(numberEntry[1]);
        leaders.push({ key: String(stringEntry[1]), value: number });
        continue;
      }
    }

    if (
      typeof rawLeader === 'object' &&
      rawLeader !== null &&
      !Array.isArray(rawLeader) &&
      'key' in rawLeader &&
      'value' in rawLeader &&
      typeof rawLeader.key === 'string' &&
      typeof rawLeader.value === 'number' &&
      Number.isFinite(rawLeader.value)
    ) {
      leaders.push({ key: rawLeader.key, value: rawLeader.value });
      continue;
    }

    if (
      Array.isArray(rawLeader) &&
      rawLeader.length === 2 &&
      typeof rawLeader[0] === 'string' &&
      typeof rawLeader[1] === 'number' &&
      Number.isFinite(rawLeader[1])
    ) {
      leaders.push({ key: rawLeader[0], value: rawLeader[1] });
      continue;
    }

    throw new ApiError(
      `The server returned an invalid leaderboard response: ${JSON.stringify(body)}`,
      response.status,
    );
  }

  return leaders;
}

// Location JSON, as returned by /location, /nearby and the "Most Hearted Locations" board.
export type LocationRecord = {
  id: number;
  name: string;
  photoUri: string;
  hearts: number;
  // Uploader's username.
  submitter: string;
};

// Spots posted by the logged-in user, most hearted first.
// WORKAROUND: no endpoint lists one user's spots yet. "Most Hearted Locations" with limit 0
// returns every location, so this downloads them all and keeps the user's own. It gets slower
// as the game grows (the server also loads each location separately). Swap the body for a
// dedicated endpoint when the backend has one; callers won't need to change.
export async function getPostedSpots(session: Session): Promise<LocationRecord[]> {
  const leaders = await getLeaderboard(session, 'Most Hearted Locations', 0);
  // Case-insensitive: the session keeps the username as typed at login.
  const me = session.username.toLowerCase();

  const spots: LocationRecord[] = [];
  for (const leader of leaders) {
    if (leader.id == null || leader.submitter?.toLowerCase() !== me) {
      continue;
    }
    spots.push({
      id: leader.id,
      name: leader.name ?? '',
      photoUri: leader.photoUri ?? '',
      hearts: leader.hearts ?? leader.value,
      submitter: leader.submitter,
    });
  }
  return spots;
}
