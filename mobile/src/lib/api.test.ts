import { API_BASE_URL, ApiError, getPostedSpots } from './api';

const session = { username: 'Tester', sessionId: 'test-session', expires: '2099-01-01T00:00:00Z' };

// "Most Hearted Locations" now returns Location JSON (LeaderboardView.mostHeartedLocations).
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

  it('returns an empty list when the user has posted nothing', async () => {
    mockFetch(200, { leaders: [] });

    expect(await getPostedSpots(session)).toEqual([]);
  });

  it('passes a 401 through as an ApiError', async () => {
    mockFetch(401, { message: 'Session expired for uid 4' });

    await expect(getPostedSpots(session)).rejects.toMatchObject({ name: 'ApiError', status: 401 });
  });

  it('reports a network failure as status 0', async () => {
    globalThis.fetch = jest.fn(async () => {
      throw new TypeError('Network request failed');
    }) as unknown as typeof fetch;

    await expect(getPostedSpots(session)).rejects.toEqual(expect.any(ApiError));
    await expect(getPostedSpots(session)).rejects.toMatchObject({ status: 0 });
  });
});
