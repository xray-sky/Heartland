import {
  abandonHunt,
  AlreadyHuntingError,
  API_BASE_URL,
  ApiError,
  beginHunt,
  ConflictError,
  createAccount,
  GameRuleError,
  getHistory,
  getHunterLeaderboard,
  getNearby,
  getPostedSpots,
  getSpotLeaderboard,
  heartSpot,
  login,
  NotFoundError,
  PHOTO_BASE_URL,
  resolvePhotoUrl,
  verifyHunt,
} from './api';

const session = { username: 'Tester', sessionId: 'test-session', expires: '2099-01-01T00:00:00Z' };

// "Most Hearted Locations" returns Location JSON (LeaderboardView.mostHeartedLocations).
const ALL_LOCATIONS = [
  { id: 7, name: 'Gas Works', photoUri: 'https://bucket/gas.jpg', hearts: 90, submitter: 'tester' },
  { id: 3, name: 'Troll', photoUri: 'https://bucket/troll.jpg', hearts: 50, submitter: 'maya_r' },
  { id: 9, name: '', photoUri: 'https://bucket/untitled.jpg', hearts: 4, submitter: 'tester' },
];

function mockFetch(status: number, body: unknown) {
  const fetchMock = jest.fn(async () => ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response);
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

function mockNetworkFailure() {
  globalThis.fetch = jest.fn(async () => {
    throw new TypeError('Network request failed');
  }) as unknown as typeof fetch;
}

// The JSON body of the n-th fetch call.
function sentBody(fetchMock: jest.Mock, call = 0): unknown {
  const init = fetchMock.mock.calls[call][1] as RequestInit;
  return JSON.parse(init.body as string);
}

describe('errors', () => {
  it('maps each status to its typed error', async () => {
    mockFetch(404, { message: 'No such location 99' });
    await expect(heartSpot(session, 99)).rejects.toEqual(expect.any(NotFoundError));

    mockFetch(409, { message: 'Username taken' });
    await expect(createAccount('maya_r', 'password1')).rejects.toEqual(expect.any(ConflictError));

    mockFetch(418, { message: 'Must have completed the search to have heart.' });
    await expect(heartSpot(session, 7)).rejects.toEqual(expect.any(GameRuleError));
  });

  it("keeps the server's message and status", async () => {
    mockFetch(418, { message: 'Must have completed the search to have heart.' });

    await expect(heartSpot(session, 7)).rejects.toMatchObject({
      message: 'Must have completed the search to have heart.',
      status: 418,
    });
  });

  it('falls back to a friendly message when the error has no body', async () => {
    globalThis.fetch = jest.fn(async () => ({
      ok: false,
      status: 500,
      json: async () => {
        throw new SyntaxError('Unexpected end of JSON');
      },
    })) as unknown as typeof fetch;

    await expect(heartSpot(session, 7)).rejects.toMatchObject({ message: 'Could not heart this spot.', status: 500 });
  });

  it('passes a 401 through as a plain ApiError', async () => {
    mockFetch(401, { message: 'Session expired for uid 4' });

    const error = await heartSpot(session, 7).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 401 });
  });

  it('reports a network failure as status 0', async () => {
    mockNetworkFailure();

    await expect(heartSpot(session, 7)).rejects.toMatchObject({ name: 'ApiError', status: 0 });
  });

  it('rejects a 200 whose body is not JSON', async () => {
    globalThis.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => {
        throw new SyntaxError('Unexpected token <');
      },
    })) as unknown as typeof fetch;

    await expect(heartSpot(session, 7)).rejects.toMatchObject({ message: 'The server returned an invalid response.' });
  });
});

describe('login', () => {
  it('returns the session', async () => {
    const fetchMock = mockFetch(200, { session_id: 'abc', expires: '2099-01-01' });

    expect(await login('Tester', 'password1')).toEqual({ username: 'Tester', sessionId: 'abc', expires: '2099-01-01' });
    expect(sentBody(fetchMock)).toEqual({ username: 'Tester', password: 'password1' });
  });

  it("shows the server's message for a wrong password", async () => {
    mockFetch(401, { message: 'Login failed.' });

    await expect(login('Tester', 'nope')).rejects.toMatchObject({ message: 'Login failed.', status: 401 });
  });
});

describe('beginHunt', () => {
  it('sends the location id and returns the start time as ISO', async () => {
    const fetchMock = mockFetch(200, { start_time: Date.UTC(2026, 10, 16, 18, 0, 0) });

    expect(await beginHunt(session, 12)).toEqual({ startTime: '2026-11-16T18:00:00.000Z' });
    expect(fetchMock).toHaveBeenCalledWith(`${API_BASE_URL}/begin`, expect.objectContaining({ method: 'POST' }));
    expect(sentBody(fetchMock)).toEqual({ session_id: 'test-session', location_id: 12 });
  });

  it('accepts a formatted date string too', async () => {
    mockFetch(200, { start_time: '2026-11-16 10:00:00.0' });

    expect(await beginHunt(session, 12)).toEqual({ startTime: '2026-11-16 10:00:00.0' });
  });

  it("reports 'already hunting' from main's 418 with the active hunt's id", async () => {
    mockFetch(418, { message: '34' });

    const error = await beginHunt(session, 12).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(AlreadyHuntingError);
    expect(error).toMatchObject({ activeLocationId: 34, status: 418 });
  });

  it("reports 'already hunting' from the documented 409", async () => {
    mockFetch(409, { message: '34' });

    await expect(beginHunt(session, 12)).rejects.toMatchObject({ name: 'AlreadyHuntingError', activeLocationId: 34 });
  });

  it('keeps other 418s (e.g. already found) as GameRuleError', async () => {
    mockFetch(418, { message: "can't re-start completed search at location 12" });

    const error = await beginHunt(session, 12).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(GameRuleError);
    expect(error).not.toBeInstanceOf(AlreadyHuntingError);
  });

  it('reports an unknown spot as NotFoundError', async () => {
    mockFetch(404, { message: 'No such location 12' });

    await expect(beginHunt(session, 12)).rejects.toEqual(expect.any(NotFoundError));
  });
});

describe('verifyHunt', () => {
  it('sends the position and returns the elapsed time', async () => {
    const fetchMock = mockFetch(200, { end_time: Date.UTC(2026, 10, 16, 18, 5, 0), elapsed: 300 });

    expect(await verifyHunt(session, 47.65, -122.3)).toEqual({
      elapsedSeconds: 300,
      endTime: '2026-11-16T18:05:00.000Z',
    });
    expect(fetchMock).toHaveBeenCalledWith(`${API_BASE_URL}/verify`, expect.anything());
    expect(sentBody(fetchMock)).toEqual({ session_id: 'test-session', latitude: 47.65, longitude: -122.3 });
  });

  it('also reads the documented elapsed_time field', async () => {
    mockFetch(200, { end_time: null, elapsed_time: 42 });

    expect(await verifyHunt(session, 47.65, -122.3)).toEqual({ elapsedSeconds: 42, endTime: null });
  });

  it("reports 'keep looking' as NotFoundError with the server's hint", async () => {
    mockFetch(404, { message: "Keep looking. It's around here somewhere." });

    await expect(verifyHunt(session, 47.65, -122.3)).rejects.toMatchObject({
      name: 'NotFoundError',
      message: "Keep looking. It's around here somewhere.",
    });
  });

  it('reports not being on a hunt as GameRuleError', async () => {
    mockFetch(418, { message: "Can't verify location while not searching." });

    await expect(verifyHunt(session, 47.65, -122.3)).rejects.toEqual(expect.any(GameRuleError));
  });

  it('rejects a reply without an elapsed time', async () => {
    mockFetch(200, { end_time: 1 });

    await expect(verifyHunt(session, 47.65, -122.3)).rejects.toMatchObject({
      message: 'The server returned an invalid verify response.',
    });
  });
});

describe('abandonHunt', () => {
  it('sends the session and returns the elapsed time', async () => {
    const fetchMock = mockFetch(200, { end_time: null, elapsed: 61 });

    expect(await abandonHunt(session)).toEqual({ elapsedSeconds: 61, endTime: null });
    expect(fetchMock).toHaveBeenCalledWith(`${API_BASE_URL}/abandon`, expect.anything());
    expect(sentBody(fetchMock)).toEqual({ session_id: 'test-session' });
  });

  it('reports not being on a hunt as GameRuleError', async () => {
    mockFetch(418, { message: 'not searching' });

    await expect(abandonHunt(session)).rejects.toEqual(expect.any(GameRuleError));
  });
});

describe('heartSpot', () => {
  it('sends the location id', async () => {
    const fetchMock = mockFetch(200, {});

    await heartSpot(session, 7);

    expect(fetchMock).toHaveBeenCalledWith(`${API_BASE_URL}/heart`, expect.anything());
    expect(sentBody(fetchMock)).toEqual({ session_id: 'test-session', location_id: 7 });
  });
});

describe('getNearby', () => {
  const NEARBY = { count: 1, locations: [ALL_LOCATIONS[1]], completed_count: 0, completed: [] };

  it('returns the hunts', async () => {
    mockFetch(200, NEARBY);

    expect(await getNearby(session, 47.65, -122.3, 1609)).toEqual(NEARBY);
  });

  it("doesn't log the response", async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    mockFetch(200, NEARBY);

    await getNearby(session, 47.65, -122.3, 1609);

    expect(log).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it('rejects a malformed reply', async () => {
    mockFetch(200, { count: 1, locations: [{ id: 'x' }], completed_count: 0, completed: [] });

    await expect(getNearby(session, 47.65, -122.3, 1609)).rejects.toMatchObject({
      message: 'The server returned an invalid nearby-hunts response.',
    });
  });
});

describe('leaderboards', () => {
  it('reads the hunters board as { username, score } rows', async () => {
    const fetchMock = mockFetch(200, { leaders: [{ username: 'maya_r', score: 12 }, { username: 'tester', score: 3 }] });

    expect(await getHunterLeaderboard(session, 5)).toEqual([
      { username: 'maya_r', score: 12 },
      { username: 'tester', score: 3 },
    ]);
    expect(sentBody(fetchMock)).toEqual({
      session_id: 'test-session',
      board_name: 'Most Successful Hunters',
      limit: '5',
    });
  });

  it('reads the spots board as Location rows', async () => {
    const fetchMock = mockFetch(200, { leaders: ALL_LOCATIONS });

    expect(await getSpotLeaderboard(session, 5)).toEqual(ALL_LOCATIONS);
    expect(sentBody(fetchMock)).toMatchObject({ board_name: 'Most Hearted Locations', limit: '5' });
  });

  it('turns a missing name into an empty string', async () => {
    mockFetch(200, { leaders: [{ id: 1, name: null, photoUri: 'a.jpg', hearts: 0, submitter: 'tester' }] });

    expect(await getSpotLeaderboard(session)).toEqual([
      { id: 1, name: '', photoUri: `${PHOTO_BASE_URL}/a.jpg`, hearts: 0, submitter: 'tester' },
    ]);
  });

  describe('rows that are not spots', () => {
    let warn: jest.SpyInstance;
    beforeEach(() => {
      warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    });
    afterEach(() => warn.mockRestore());

    it('gives an empty list (not an error) for { username, score } rows, as the live server sends', async () => {
      mockFetch(200, { leaders: [{ username: 'maya_r', score: 12 }, { username: 'tester', score: 3 }] });

      expect(await getSpotLeaderboard(session)).toEqual([]);
    });

    it('skips rows missing id or photoUri and keeps the rest', async () => {
      mockFetch(200, {
        leaders: [
          ALL_LOCATIONS[0],
          { name: 'No id', photoUri: 'x.jpg', hearts: 1, submitter: 'tester' },
          { id: 2, name: 'No photo', photoUri: null, hearts: 1, submitter: 'tester' },
          ALL_LOCATIONS[1],
        ],
      });

      expect(await getSpotLeaderboard(session)).toEqual([ALL_LOCATIONS[0], ALL_LOCATIONS[1]]);
    });

    it('warns once with the number of skipped rows', async () => {
      mockFetch(200, { leaders: [ALL_LOCATIONS[0], { username: 'a', score: 1 }, { username: 'b', score: 2 }] });

      await getSpotLeaderboard(session);

      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toContain('skipped 2 of 3 rows');
    });

    it("doesn't warn when every row is a spot", async () => {
      mockFetch(200, { leaders: ALL_LOCATIONS });

      await getSpotLeaderboard(session);

      expect(warn).not.toHaveBeenCalled();
    });
  });

  it('still fails for a body without a leaders array, a non-200, or the network', async () => {
    mockFetch(200, { leaders: { maya_r: 12 } });
    await expect(getSpotLeaderboard(session)).rejects.toMatchObject({
      message: 'The server returned an invalid leaderboard response.',
    });

    mockFetch(500, { message: 'boom' });
    await expect(getSpotLeaderboard(session)).rejects.toMatchObject({ status: 500 });

    mockNetworkFailure();
    await expect(getSpotLeaderboard(session)).rejects.toMatchObject({ status: 0 });
  });

  it('keeps the hunters board strict', async () => {
    mockFetch(200, { leaders: { maya_r: 12 } });
    await expect(getHunterLeaderboard(session)).rejects.toMatchObject({
      message: 'The server returned an invalid leaderboard response.',
    });
  });
});

describe('getPostedSpots', () => {
  it('asks for every location on the Most Hearted Locations board', async () => {
    const fetchMock = mockFetch(200, { leaders: ALL_LOCATIONS });

    await getPostedSpots(session);

    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/leaderboard`,
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ session_id: 'test-session', board_name: 'Most Hearted Locations', limit: '0' }),
      }),
    );
  });

  it("keeps only the user's own spots, matching the username case-insensitively", async () => {
    mockFetch(200, { leaders: ALL_LOCATIONS });

    expect(await getPostedSpots(session)).toEqual([
      { id: 7, name: 'Gas Works', photoUri: 'https://bucket/gas.jpg', hearts: 90, submitter: 'tester' },
      { id: 9, name: '', photoUri: 'https://bucket/untitled.jpg', hearts: 4, submitter: 'tester' },
    ]);
  });

  it('matches submitters ignoring case and surrounding spaces', async () => {
    mockFetch(200, { leaders: [{ id: 1, name: 'A', photoUri: 'a.jpg', hearts: 1, submitter: ' TESTER ' }] });

    expect(await getPostedSpots(session)).toHaveLength(1);
  });

  it('returns an empty list when the user has posted nothing', async () => {
    mockFetch(200, { leaders: [] });

    expect(await getPostedSpots(session)).toEqual([]);
  });

  it('returns an empty list (not an error) when the board has no spot rows', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockFetch(200, { leaders: [{ username: 'tester', score: 312 }] });

    expect(await getPostedSpots(session)).toEqual([]);
    warn.mockRestore();
  });

  it('passes a 401 through as an ApiError', async () => {
    mockFetch(401, { message: 'Session expired for uid 4' });

    await expect(getPostedSpots(session)).rejects.toMatchObject({ name: 'ApiError', status: 401 });
  });
});

describe('getHistory', () => {
  // As Search.history() on main sends it: timestamps as epoch ms, photo_uri as the stored key.
  const ROWS = [
    {
      location_id: 21,
      name: 'Troll',
      photo_uri: './photos/troll.jpg',
      start_time: 1_763_460_000_000,
      end_time: 1_763_460_300_000,
      elapsed_time: 300,
      completed: true,
      tries: 1,
    },
    {
      location_id: 34,
      name: null,
      photo_uri: null,
      start_time: 1_763_380_800_000,
      end_time: null,
      elapsed_time: 40,
      completed: false,
      tries: 2,
    },
  ];

  it('POSTs the session to /history and maps each row', async () => {
    const fetchMock = mockFetch(200, { count: 2, history: ROWS });

    expect(await getHistory(session)).toEqual([
      {
        locationId: 21,
        name: 'Troll',
        photoUri: `${PHOTO_BASE_URL}/photos/troll.jpg`,
        startTime: new Date(1_763_460_000_000).toISOString(),
        endTime: new Date(1_763_460_300_000).toISOString(),
        elapsedSeconds: 300,
        completed: true,
        tries: 1,
      },
      {
        locationId: 34,
        name: '',
        photoUri: '',
        startTime: new Date(1_763_380_800_000).toISOString(),
        endTime: null,
        elapsedSeconds: 40,
        completed: false,
        tries: 2,
      },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/history`,
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ session_id: 'test-session' }) }),
    );
  });

  it('returns [] for a user with no hunts', async () => {
    mockFetch(200, { count: 0, history: [] });

    expect(await getHistory(session)).toEqual([]);
  });

  it('rejects with NotFoundError when the server has no /history route (404)', async () => {
    mockFetch(404, { message: 'Endpoint POST /history not found' });

    await expect(getHistory(session)).rejects.toEqual(expect.any(NotFoundError));
  });

  it('rejects a reply without a history array, or a row without location_id/completed', async () => {
    mockFetch(200, { count: 1 });
    await expect(getHistory(session)).rejects.toThrow('invalid history');

    mockFetch(200, { count: 1, history: [{ name: 'No id' }] });
    await expect(getHistory(session)).rejects.toThrow('invalid history');
  });
});

describe('resolvePhotoUrl', () => {
  it('builds the S3 URL from a ./photos path, as Location.getPhotoUri() does', () => {
    expect(resolvePhotoUrl('./photos/abc.jpg')).toBe('https://heartland-photos.s3.us-east-2.amazonaws.com/photos/abc.jpg');
  });

  it('builds the S3 URL from a bare key', () => {
    expect(resolvePhotoUrl('photos/abc.jpg')).toBe(`${PHOTO_BASE_URL}/photos/abc.jpg`);
    expect(resolvePhotoUrl('abc.jpg')).toBe(`${PHOTO_BASE_URL}/abc.jpg`);
    expect(resolvePhotoUrl('/photos/abc.jpg')).toBe(`${PHOTO_BASE_URL}/photos/abc.jpg`);
  });

  it('passes full URLs through unchanged', () => {
    expect(resolvePhotoUrl('https://heartland-photos.s3.us-east-2.amazonaws.com/photos/abc.jpg')).toBe(
      'https://heartland-photos.s3.us-east-2.amazonaws.com/photos/abc.jpg',
    );
    expect(resolvePhotoUrl('http://example.com/a.png')).toBe('http://example.com/a.png');
  });

  it("returns '' for a missing photo, so the stamp shows its placeholder", () => {
    expect(resolvePhotoUrl(null)).toBe('');
    expect(resolvePhotoUrl(undefined)).toBe('');
    expect(resolvePhotoUrl('   ')).toBe('');
  });
});

// The live server sends full S3 URLs; main (Ray's LeaderboardView change, /history) sends the
// stored key. Every screen gets a full URL either way, because parseHunt resolves it.
describe('photo URLs from either backend', () => {
  const KEY = './photos/troll.jpg';
  const URL = `${PHOTO_BASE_URL}/photos/troll.jpg`;
  const spot = (photoUri: string | null) => ({ id: 3, name: 'Troll', photoUri, hearts: 50, submitter: 'tester' });

  it.each([
    ['a bare ./photos key (main)', KEY],
    ['a full S3 URL (live server)', URL],
  ])('/nearby hunts (and Found It, which shows them) get the full URL from %s', async (_, photoUri) => {
    mockFetch(200, { count: 1, locations: [spot(photoUri)], completed_count: 0, completed: [] });

    const { locations } = await getNearby(session, 47.65, -122.3, 1609);
    expect(locations[0].photoUri).toBe(URL);
  });

  it.each([
    ['a bare ./photos key (main)', KEY],
    ['a full S3 URL (live server)', URL],
  ])('Spots board rows and Your Spots get the full URL from %s', async (_, photoUri) => {
    mockFetch(200, { leaders: [spot(photoUri)] });
    expect((await getSpotLeaderboard(session))[0].photoUri).toBe(URL);

    mockFetch(200, { leaders: [spot(photoUri)] });
    expect((await getPostedSpots(session))[0].photoUri).toBe(URL);
  });

  it("a hunt with no photo gets '' (the placeholder), not a broken bucket URL", async () => {
    mockFetch(200, { count: 1, locations: [spot(null)], completed_count: 0, completed: [] });

    const { locations } = await getNearby(session, 47.65, -122.3, 1609);
    expect(locations[0].photoUri).toBe('');
  });
});
