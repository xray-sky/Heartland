import { File } from 'expo-file-system';

export const API_BASE_URL = 'http://heartland-env.eba-2ajphcdc.us-east-2.elasticbeanstalk.com';

// Where the deployed server stores spot photos (bucket heartland-photos, us-east-2). Must match
// Location.getPhotoUri() on the backend.
export const PHOTO_BASE_URL = 'https://heartland-photos.s3.us-east-2.amazonaws.com';

export type Session = {
  username: string;
  sessionId: string;
  expires: string;
};

// A spot, as the server sends it from /location, /nearby and the "Most Hearted Locations"
// board (Location JSON). Players call someone else's spot a "hunt".
export type Hunt = {
  id: number;
  // May be an empty string; show "Untitled spot" in the UI (huntDisplayName).
  name: string;
  // Full URL (parseHunt runs it through resolvePhotoUrl), or '' for no photo. Turn it into an
  // image with lib/huntPhoto.ts.
  photoUri: string;
  hearts: number;
  // Uploader's username.
  submitter: string;
  // Client-side extras the server doesn't send yet. Only show them when present.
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

// ---------------------------------------------------------------------------------------
// Errors
//
// Every failed call rejects with an ApiError. The subclasses match the status codes the
// server uses on purpose, so screens can branch with `instanceof`:
//   0    network failure (ApiError)
//   401  missing or expired session (ApiError; pass it to handleUnauthorized in lib/authRedirect.ts)
//   404  NotFoundError: no such location, or /verify "keep looking"
//   409  ConflictError: e.g. /join with a taken username
//   418  GameRuleError: a game rule was broken (not hunting, already found, ...)
// ---------------------------------------------------------------------------------------

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class NotFoundError extends ApiError {
  constructor(message: string) {
    super(message, 404);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends ApiError {
  constructor(message: string) {
    super(message, 409);
    this.name = 'ConflictError';
  }
}

export class GameRuleError extends ApiError {
  constructor(message: string) {
    super(message, 418);
    this.name = 'GameRuleError';
  }
}

// /begin while the player is already on another hunt.
export class AlreadyHuntingError extends ApiError {
  constructor(
    readonly activeLocationId: number,
    status: number,
  ) {
    super('You are already on a hunt.', status);
    this.name = 'AlreadyHuntingError';
  }
}

function errorFor(status: number, message: string): ApiError {
  switch (status) {
    case 404:
      return new NotFoundError(message);
    case 409:
      return new ConflictError(message);
    case 418:
      return new GameRuleError(message);
    default:
      return new ApiError(message, status);
  }
}

// POSTs to the server and returns the parsed JSON body. `fallbackMessage` is used when an
// error response has no `message` of its own.
async function post(path: string, body: Record<string, unknown> | FormData, fallbackMessage: string): Promise<unknown> {
  let response: Response;
  try {
    response =
      body instanceof FormData
        ? await fetch(`${API_BASE_URL}${path}`, { method: 'POST', body })
        : await fetch(`${API_BASE_URL}${path}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          });
  } catch {
    throw new ApiError('Unable to connect to the Heartland server.', 0);
  }

  let json: unknown;
  let parsed = true;
  try {
    json = await response.json();
  } catch {
    parsed = false;
  }

  if (!response.ok) {
    const message = isRecord(json) && typeof json.message === 'string' ? json.message : fallbackMessage;
    throw errorFor(response.status, message);
  }
  if (!parsed) {
    throw new ApiError('The server returned an invalid response.', response.status);
  }
  return json;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalid(what: string, status = 200): ApiError {
  return new ApiError(`The server returned an invalid ${what} response.`, status);
}

// The server serialises timestamps as epoch milliseconds; the API doc says date strings.
// Accept both and always hand the app an ISO string.
function toIsoTime(raw: unknown): string | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return new Date(raw).toISOString();
  }
  if (typeof raw === 'string' && raw.trim() !== '') {
    return raw;
  }
  return null;
}

// ---------------------------------------------------------------------------------------
// Accounts
// ---------------------------------------------------------------------------------------

async function authenticate(path: '/login' | '/join', username: string, password: string): Promise<Session> {
  const body = await post(path, { username, password }, 'Authentication failed.');
  if (!isRecord(body) || typeof body.session_id !== 'string' || typeof body.expires !== 'string') {
    throw new ApiError('The server returned an invalid session.', 200);
  }
  return { username, sessionId: body.session_id, expires: body.expires };
}

export function login(username: string, password: string): Promise<Session> {
  return authenticate('/login', username, password);
}

export function createAccount(username: string, password: string): Promise<Session> {
  return authenticate('/join', username, password);
}

// POST /logout { session_id } → 200 {}. The server deletes all of this user's sessions.
export async function logout(session: Session): Promise<void> {
  await post('/logout', { session_id: session.sessionId }, 'Could not log out on the server.');
}


// ---------------------------------------------------------------------------------------
// Spots
// ---------------------------------------------------------------------------------------

// JSON sent in the `body` part of POST /submit (multipart, alongside the `bitmap` photo).
export type SubmitSpotBody = {
  session_id: string;
  // The spot's title (Locations.name, VARCHAR(32)). Validate with lib/spotTitle.ts first.
  name: string;
};

// POST /submit (multipart): `body` JSON plus the `bitmap` photo, which must carry GPS EXIF.
// 404 = the photo has no location data.
export async function submitSpot(session: Session, photoUri: string, name: string): Promise<void> {
  const request: SubmitSpotBody = { session_id: session.sessionId, name: name.trim() };
  const form = new FormData();
  form.append('body', JSON.stringify(request));
  form.append('bitmap', new File(photoUri), 'spot.jpg');
  await post('/submit', form, 'Could not post this spot.');
}

export async function getNearby(
  session: Session,
  latitude: number,
  longitude: number,
  radius: number,
): Promise<NearbyResponse> {
  const body = await post(
    '/nearby',
    { session_id: session.sessionId, latitude, longitude, radius },
    'Could not load nearby hunts.',
  );

  if (
    !isRecord(body) ||
    typeof body.count !== 'number' ||
    !Array.isArray(body.locations) ||
    typeof body.completed_count !== 'number' ||
    !Array.isArray(body.completed)
  ) {
    throw invalid('nearby-hunts');
  }

  const locations = body.locations.map((raw) => {
    const hunt = parseHunt(raw);
    if (hunt == null) {
      throw invalid('nearby-hunts');
    }
    return hunt;
  });
  return {
    count: body.count,
    locations,
    completed_count: body.completed_count,
    completed: body.completed.filter((id): id is number => typeof id === 'number'),
  };
}

// Location JSON → Hunt. Returns null unless id and hearts are numbers and submitter is a
// string. A missing name or photo becomes '' (the UI shows "Untitled spot" / no photo).
function parseHunt(raw: unknown): Hunt | null {
  if (
    !isRecord(raw) ||
    typeof raw.id !== 'number' ||
    typeof raw.hearts !== 'number' ||
    typeof raw.submitter !== 'string'
  ) {
    return null;
  }
  return {
    id: raw.id,
    name: typeof raw.name === 'string' ? raw.name : '',
    photoUri: resolvePhotoUrl(raw.photoUri),
    hearts: raw.hearts,
    submitter: raw.submitter,
  };
}

// POST /heart { session_id, location_id } → 200 {}.
// 404 NotFoundError: no such spot. 418 GameRuleError: the player hasn't found it yet.
export async function heartSpot(session: Session, locationId: number): Promise<void> {
  await post('/heart', { session_id: session.sessionId, location_id: locationId }, 'Could not heart this spot.');
}

// ---------------------------------------------------------------------------------------
// Hunts (gameplay)
// ---------------------------------------------------------------------------------------

export type HuntResult = {
  // Seconds spent on this hunt, across all attempts.
  elapsedSeconds: number;
  endTime: string | null;
};

// POST /begin { session_id, location_id } → 200 { start_time }.
// AlreadyHuntingError: the player is on another hunt (its id is `activeLocationId`).
// 404 NotFoundError: no such spot. 418 GameRuleError: already found (or, once Ray's
// nearby_exclude_own branch lands, the player's own spot).
export async function beginHunt(session: Session, locationId: number): Promise<{ startTime: string | null }> {
  let body: unknown;
  try {
    body = await post('/begin', { session_id: session.sessionId, location_id: locationId }, 'Could not start this hunt.');
  } catch (caught) {
    // "Already hunting" replies carry the active hunt's id as the whole message. Main sends
    // it as a 418; the API doc (and Ray's nearby_exclude_own branch) send a 409.
    if ((caught instanceof GameRuleError || caught instanceof ConflictError) && /^\d+$/.test(caught.message.trim())) {
      throw new AlreadyHuntingError(Number(caught.message.trim()), caught.status);
    }
    throw caught;
  }

  if (!isRecord(body)) {
    throw invalid('begin-hunt');
  }
  return { startTime: toIsoTime(body.start_time) };
}

// POST /verify { session_id, latitude, longitude } → 200 { end_time, elapsed }.
// 404 NotFoundError: not close enough yet ("keep looking"). 418 GameRuleError: not on a hunt.
export async function verifyHunt(session: Session, latitude: number, longitude: number): Promise<HuntResult> {
  const body = await post(
    '/verify',
    { session_id: session.sessionId, latitude, longitude },
    'Could not check your location.',
  );
  return parseHuntResult(body, 'verify');
}

// POST /abandon { session_id } → 200 { end_time, elapsed }. The attempt is kept, so the
// player can start the same hunt again later. 418 GameRuleError: not on a hunt.
export async function abandonHunt(session: Session): Promise<HuntResult> {
  const body = await post('/abandon', { session_id: session.sessionId }, 'Could not abandon this hunt.');
  return parseHuntResult(body, 'abandon');
}

function parseHuntResult(body: unknown, what: string): HuntResult {
  if (!isRecord(body)) {
    throw invalid(what);
  }
  // The server sends `elapsed`; the API doc says `elapsed_time`.
  const elapsed = body.elapsed ?? body.elapsed_time;
  if (typeof elapsed !== 'number') {
    throw invalid(what);
  }
  return { elapsedSeconds: elapsed, endTime: toIsoTime(body.end_time) };
}

// ---------------------------------------------------------------------------------------
// Leaderboards
// ---------------------------------------------------------------------------------------

export type HunterRanking = {
  username: string;
  // Number of hunts completed.
  score: number;
};

type BoardName = 'Most Hearted Locations' | 'Most Successful Hunters';

// POST /leaderboard { session_id, board_name, limit } → 200 { leaders: [...] }.
// limit: top n rows; 0 = every row.
async function getBoard(session: Session, boardName: BoardName, limit: number): Promise<unknown[]> {
  const body = await post(
    '/leaderboard',
    { session_id: session.sessionId, board_name: boardName, limit: String(limit) },
    'Could not load the leaderboard.',
  );
  if (!isRecord(body) || !Array.isArray(body.leaders)) {
    throw invalid('leaderboard');
  }
  return body.leaders;
}

// "Most Successful Hunters": [{ username, score }], best first.
export async function getHunterLeaderboard(session: Session, limit = 10): Promise<HunterRanking[]> {
  const rows = await getBoard(session, 'Most Successful Hunters', limit);
  return rows.map((row) => {
    if (!isRecord(row) || typeof row.username !== 'string' || typeof row.score !== 'number') {
      throw invalid('leaderboard');
    }
    return { username: row.username, score: row.score };
  });
}

// "Most Hearted Locations": spots (Location JSON), most hearted first.
//
// Rows that aren't spots (no id or photoUri) are skipped rather than failing the whole board:
// the live server has been seen sending { username, score } rows here, which then gives [].
// Only real failures throw: network, non-200 status, or a body that isn't { leaders: [...] }.
export async function getSpotLeaderboard(session: Session, limit = 10): Promise<Hunt[]> {
  const rows = await getBoard(session, 'Most Hearted Locations', limit);

  const spots: Hunt[] = [];
  for (const row of rows) {
    const hunt = isRecord(row) && typeof row.photoUri === 'string' ? parseHunt(row) : null;
    if (hunt != null) {
      spots.push(hunt);
    }
  }

  const skipped = rows.length - spots.length;
  if (skipped > 0 && __DEV__) {
    console.warn(`[api] getSpotLeaderboard skipped ${skipped} of ${rows.length} rows that aren't spots.`);
  }
  return spots;
}

// Spots posted by the logged-in user, most hearted first. [] when the board has no spot rows.
// WORKAROUND: no endpoint on main lists one user's spots. "Most Hearted Locations" with
// limit 0 returns every location, so this downloads them all and keeps the user's own.
// Swap the body for a dedicated endpoint when the backend has one; callers won't change.
export async function getPostedSpots(session: Session): Promise<Hunt[]> {
  const spots = await getSpotLeaderboard(session, 0);
  return spots.filter((spot) => sameUsername(spot.submitter, session.username));
}

// The session keeps the username as typed at login (trimmed). Compare ignoring case and
// surrounding spaces so harmless differences can't hide a user's own spots.
export function sameUsername(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

// ---------------------------------------------------------------------------------------
// History (Your Finds)
// ---------------------------------------------------------------------------------------

// One /history row: a hunt this user has started, found or not.
export type HistoryEntry = {
  locationId: number;
  // May be an empty string, like Hunt.name.
  name: string;
  // Full URL, or '' when the spot has no photo.
  photoUri: string;
  startTime: string | null;
  endTime: string | null;
  elapsedSeconds: number;
  completed: boolean;
  tries: number;
};

// POST /history { session_id } → 200 { count, history: [{ location_id, name, photo_uri,
// start_time, end_time, elapsed_time, completed, tries }] }, most recently started first
// (Search.history() on main). 404 NotFoundError: a server without /history yet.
export async function getHistory(session: Session): Promise<HistoryEntry[]> {
  const body = await post('/history', { session_id: session.sessionId }, 'Could not load your finds.');
  if (!isRecord(body) || !Array.isArray(body.history)) {
    throw invalid('history');
  }
  return body.history.map((raw) => {
    const entry = parseHistoryEntry(raw);
    if (entry == null) {
      throw invalid('history');
    }
    return entry;
  });
}

function parseHistoryEntry(raw: unknown): HistoryEntry | null {
  if (!isRecord(raw) || typeof raw.location_id !== 'number' || typeof raw.completed !== 'boolean') {
    return null;
  }
  return {
    locationId: raw.location_id,
    name: typeof raw.name === 'string' ? raw.name : '',
    photoUri: resolvePhotoUrl(raw.photo_uri),
    startTime: toIsoTime(raw.start_time),
    endTime: toIsoTime(raw.end_time),
    elapsedSeconds: typeof raw.elapsed_time === 'number' ? raw.elapsed_time : 0,
    completed: raw.completed,
    tries: typeof raw.tries === 'number' ? raw.tries : 0,
  };
}

// Every photo from the server goes through here. The deployed server sends full S3 URLs;
// main now sends the stored key (e.g. "./photos/abc.jpg") from /history and the Spots
// board. Build the URL the way Location.getPhotoUri() does: drop a leading "./" and append
// the key to the bucket URL. Full URLs pass through; anything else becomes ''.
export function resolvePhotoUrl(raw: unknown): string {
  if (typeof raw !== 'string' || raw.trim() === '') {
    return '';
  }
  const value = raw.trim();
  if (/^https?:\/\//i.test(value)) {
    return value;
  }
  const key = value.replace(/^\.\//, '').replace(/^\/+/, '');
  return `${PHOTO_BASE_URL}/${key}`;
}
