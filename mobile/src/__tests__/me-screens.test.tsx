import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import MeScreen from '@/app/(tabs)/me/index';
import UserSettingsScreen from '@/app/(tabs)/me/settings';
import { colors } from '@/constants/theme';
import { API_BASE_URL, ApiError, PHOTO_BASE_URL, getHistory, getPostedSpots, type HistoryEntry, type Hunt } from '@/lib/api';
import { clearSession, getSession, setSession } from '@/lib/session';
import { refreshProfile } from '@/lib/useProfile';

// Screen-level tests with a mocked router. me-stack.test.tsx covers the same flows
// through the real routes with renderRouter.
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), navigate: jest.fn(), back: jest.fn() },
  // Rendered on its own, the screen is "focused" once, on mount.
  useFocusEffect: (effect: () => void) => require('react').useEffect(() => effect(), [effect]),
}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
// No network: the Me screen's data calls are mocked; everything else in api.ts is real.
jest.mock('@/lib/api', () => ({ ...jest.requireActual('@/lib/api'), getPostedSpots: jest.fn(), getHistory: jest.fn() }));

const mockGetPostedSpots = getPostedSpots as jest.MockedFunction<typeof getPostedSpots>;
const mockGetHistory = getHistory as jest.MockedFunction<typeof getHistory>;
const realApi = jest.requireActual<typeof import('@/lib/api')>('@/lib/api');

// What getHistory returns: two finds (found out of start order) and one hunt not found yet.
const MY_HISTORY: HistoryEntry[] = [
  {
    locationId: 21,
    name: 'Troll',
    photoUri: `${PHOTO_BASE_URL}/photos/troll.jpg`,
    startTime: '2026-11-18T10:00:00.000Z',
    endTime: '2026-11-18T10:05:00.000Z',
    elapsedSeconds: 300,
    completed: true,
    tries: 1,
  },
  {
    locationId: 34,
    name: 'Abandoned for now',
    photoUri: `${PHOTO_BASE_URL}/photos/abandoned.jpg`,
    startTime: '2026-11-17T12:00:00.000Z',
    endTime: null,
    elapsedSeconds: 40,
    completed: false,
    tries: 2,
  },
  {
    locationId: 31,
    name: '',
    photoUri: `${PHOTO_BASE_URL}/photos/down-under.jpg`,
    startTime: '2026-11-16T09:00:00.000Z',
    endTime: '2026-11-19T08:00:00.000Z',
    elapsedSeconds: 125,
    completed: true,
    tries: 3,
  },
];

const signedIn = { username: 'tester', sessionId: 'test-session', expires: '2099-01-01T00:00:00Z' };

// What getPostedSpots returns for 'tester': Location JSON, real hearts, no find counts.
const MY_SPOTS: Hunt[] = [
  { id: 7, name: 'Gas Works', photoUri: 'https://bucket/gas.jpg', hearts: 90, submitter: 'tester' },
  { id: 9, name: 'Fremont Rocket', photoUri: 'https://bucket/rocket.jpg', hearts: 4, submitter: 'tester' },
];

function expectStamps(spots: { id: number }[], present: boolean) {
  for (const spot of spots) {
    const stamp = screen.queryByTestId(`stamp-${spot.id}`);
    if (present) {
      expect(stamp).toBeOnTheScreen();
    } else {
      expect(stamp).not.toBeOnTheScreen();
    }
  }
}

async function renderMeLoaded() {
  await render(<MeScreen />);
  expect(await screen.findByText('2 spots posted · 94 hearts')).toBeOnTheScreen();
}

beforeEach(() => {
  jest.clearAllMocks();
  setSession(signedIn);
  mockGetPostedSpots.mockResolvedValue(MY_SPOTS);
  mockGetHistory.mockResolvedValue([]);
  globalThis.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({}) }) as Response);
});
afterEach(() => clearSession());

describe('creamDeep background', () => {
  it('Me sits on colors.creamDeep', async () => {
    await renderMeLoaded();
    expect(screen.root).toHaveStyle({ backgroundColor: colors.creamDeep });
  });

  it('User Settings sits on colors.creamDeep', async () => {
    await render(<UserSettingsScreen />);
    expect(screen.root).toHaveStyle({ backgroundColor: colors.creamDeep });
  });
});

describe('Me screen', () => {
  it('shows a loading state, then the username and real totals', async () => {
    // Hold the request open so the loading state can be seen.
    let finish: (spots: Hunt[]) => void = () => {};
    mockGetPostedSpots.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    await render(<MeScreen />);

    expect(screen.getByRole('heading', { name: 'tester' })).toBeOnTheScreen();
    expect(screen.getByText('Loading your stamp book...')).toBeOnTheScreen();
    expect(screen.getByLabelText('Loading')).toBeOnTheScreen();

    await act(async () => finish(MY_SPOTS));
    expect(await screen.findByText('2 spots posted · 94 hearts')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Loading')).not.toBeOnTheScreen();
    expect(mockGetPostedSpots).toHaveBeenCalledWith(signedIn);
  });

  it('Your Spots shows real spots with their hearts and no made-up find counts', async () => {
    await renderMeLoaded();

    expectStamps(MY_SPOTS, true);
    expect(screen.getByText('♡ 90')).toBeOnTheScreen();
    expect(screen.getByText('♡ 4')).toBeOnTheScreen();
    expect(screen.queryByText(/finds/)).not.toBeOnTheScreen();
    // 2 stamps + Post a spot, then one empty row.
    expect(screen.getAllByTestId('stamp-slot-empty')).toHaveLength(3);
  });

  it('the toggle switches between Your Spots and Your Finds', async () => {
    await renderMeLoaded();

    await fireEvent.press(screen.getByRole('button', { name: 'Your Finds' }));
    expectStamps(MY_SPOTS, false);
    expect(screen.queryByRole('button', { name: 'Post a spot' })).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Your Spots' }));
    expectStamps(MY_SPOTS, true);
    expect(screen.getByRole('button', { name: 'Post a spot' })).toBeOnTheScreen();
  });

  it('Your Spots has no empty-state message once the player has spots', async () => {
    await renderMeLoaded();

    expect(screen.queryByText('No spots yet')).not.toBeOnTheScreen();
  });

  it('Your Finds says "No finds yet" (no made-up spot) and links to Discover', async () => {
    await renderMeLoaded();

    await fireEvent.press(screen.getByRole('button', { name: 'Your Finds' }));

    expect(screen.getByRole('heading', { name: 'No finds yet' })).toBeOnTheScreen();
    expect(screen.queryByTestId(/^stamp-\d+$/)).not.toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Find a hunt' }));
    expect(router.navigate).toHaveBeenCalledWith('/(tabs)');
  });

  it('Your Finds shows completed hunts only, most recently found first, with name, photo and time', async () => {
    mockGetHistory.mockResolvedValue(MY_HISTORY);
    await renderMeLoaded();

    await fireEvent.press(screen.getByRole('button', { name: 'Your Finds' }));
    const stamps = screen.getAllByTestId(/^stamp-\d+$/).map((stamp) => stamp.props.testID);
    expect(stamps).toEqual(['stamp-31', 'stamp-21']);
    expect(screen.queryByText('Abandoned for now')).not.toBeOnTheScreen();
    expect(screen.queryByRole('heading', { name: 'No finds yet' })).not.toBeOnTheScreen();

    expect(screen.getByText('Untitled spot')).toBeOnTheScreen();
    expect(screen.getByLabelText('Photo of Troll').props.source).toEqual({ uri: `${PHOTO_BASE_URL}/photos/troll.jpg` });
    expect(screen.getByText('Found in 5m 00s')).toBeOnTheScreen();
    expect(screen.getByText('Found in 2m 05s')).toBeOnTheScreen();
  });

  it('a find whose photo fails to load shows the creamDeep placeholder', async () => {
    mockGetHistory.mockResolvedValue([MY_HISTORY[0]]);
    await renderMeLoaded();
    await fireEvent.press(screen.getByRole('button', { name: 'Your Finds' }));

    await fireEvent(screen.getByLabelText('Photo of Troll'), 'error');
    expect(screen.queryByLabelText('Photo of Troll')).not.toBeOnTheScreen();
    const placeholder = screen.getByTestId('stamp-photo-placeholder');
    expect(placeholder).toHaveStyle({ backgroundColor: colors.creamDeep });
  });

  it('when the server has no /history yet (404), Your Finds says "No finds yet" with no error', async () => {
    // Real getHistory over a fetch that 404s /history, as the live server does today.
    mockGetHistory.mockImplementation(realApi.getHistory);
    globalThis.fetch = jest.fn(async (url: string) =>
      url.endsWith('/history')
        ? ({ ok: false, status: 404, json: async () => ({ message: 'Endpoint POST /history not found' }) } as Response)
        : ({ ok: true, status: 200, json: async () => ({}) } as Response),
    ) as unknown as typeof fetch;
    await renderMeLoaded();

    await fireEvent.press(screen.getByRole('button', { name: 'Your Finds' }));
    expect(screen.getByRole('heading', { name: 'No finds yet' })).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeOnTheScreen();
  });

  it('other /history failures show the error, like Your Spots', async () => {
    mockGetHistory.mockRejectedValueOnce(new ApiError('boom', 500));
    await render(<MeScreen />);

    expect(await screen.findByText("Couldn't load your stamp book.")).toBeOnTheScreen();
  });

  it('reloads finds along with spots (refreshProfile, and each time Me comes into focus)', async () => {
    await renderMeLoaded();
    expect(mockGetHistory).toHaveBeenCalledTimes(1);
    expect(mockGetHistory).toHaveBeenCalledWith(signedIn);

    mockGetHistory.mockResolvedValue([MY_HISTORY[0]]);
    await act(async () => refreshProfile());
    await fireEvent.press(screen.getByRole('button', { name: 'Your Finds' }));
    expect(await screen.findByTestId('stamp-21')).toBeOnTheScreen();
    expect(mockGetHistory).toHaveBeenCalledTimes(2);
  });

  it('shows "0 spots posted", "No spots yet" and the Post slot for a new player', async () => {
    mockGetPostedSpots.mockResolvedValue([]);
    await render(<MeScreen />);

    expect(await screen.findByText('0 spots posted · 0 hearts')).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'No spots yet' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Post a spot' })).toBeOnTheScreen();
  });

  it("with the live server's { username, score } rows, Your Spots shows \"No spots yet\", not the error screen", async () => {
    // Real getPostedSpots over a mocked fetch, as on device.
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { getPostedSpots: realGetPostedSpots } = jest.requireActual<typeof import('@/lib/api')>('@/lib/api');
    mockGetPostedSpots.mockImplementation(realGetPostedSpots);
    globalThis.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ leaders: [{ username: 'tester', score: 312 }] }),
    })) as unknown as typeof fetch;
    await render(<MeScreen />);

    expect(await screen.findByRole('heading', { name: 'No spots yet' })).toBeOnTheScreen();
    expect(screen.getByText('0 spots posted · 0 hearts')).toBeOnTheScreen();
    expect(screen.queryByText("Couldn't load your stamp book.")).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeOnTheScreen();
    warn.mockRestore();
  });

  it('refreshProfile() reloads a mounted Me screen', async () => {
    await renderMeLoaded();
    const newSpot: Hunt = { id: 12, name: '', photoUri: '', hearts: 0, submitter: 'tester' };
    mockGetPostedSpots.mockResolvedValue([...MY_SPOTS, newSpot]);

    await act(async () => refreshProfile());

    expect(await screen.findByText('3 spots posted · 94 hearts')).toBeOnTheScreen();
    expect(screen.getByTestId('stamp-12')).toBeOnTheScreen();
  });

  it('keeps the stamps on screen when a background refresh fails', async () => {
    await renderMeLoaded();
    mockGetPostedSpots.mockRejectedValueOnce(new ApiError('Unable to connect to the Heartland server.', 0));

    await act(async () => refreshProfile());

    expect(screen.getByText('2 spots posted · 94 hearts')).toBeOnTheScreen();
    expectStamps(MY_SPOTS, true);
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeOnTheScreen();
  });

  it('when offline, shows a short error and Try again reloads', async () => {
    mockGetPostedSpots.mockRejectedValueOnce(new ApiError('Unable to connect to the Heartland server.', 0));
    await render(<MeScreen />);

    expect(await screen.findByText("Can't reach Heartland. Check your connection.")).toBeOnTheScreen();
    expect(router.replace).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('2 spots posted · 94 hearts')).toBeOnTheScreen();
    expect(screen.queryByText("Can't reach Heartland. Check your connection.")).not.toBeOnTheScreen();
    expect(mockGetPostedSpots).toHaveBeenCalledTimes(2);
  });

  it('shows a general error for other server failures', async () => {
    mockGetPostedSpots.mockRejectedValueOnce(new ApiError('boom', 500));
    await render(<MeScreen />);

    expect(await screen.findByText("Couldn't load your stamp book.")).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeOnTheScreen();
  });

  it('on a 401 (session expired), clears the session and returns to Login', async () => {
    mockGetPostedSpots.mockRejectedValueOnce(new ApiError('Session expired for uid 4', 401));
    await render(<MeScreen />);

    await screen.findByRole('heading');
    await waitForReplace('/login');
    expect(getSession()).toBeNull();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeOnTheScreen();
  });

  it('with no session at all, returns to Login without calling the server', async () => {
    clearSession();
    await render(<MeScreen />);

    await waitForReplace('/login');
    expect(mockGetPostedSpots).not.toHaveBeenCalled();
  });

  it('the gear opens User Settings and Post a spot opens the Post tab', async () => {
    await renderMeLoaded();

    await fireEvent.press(screen.getByRole('button', { name: 'User settings' }));
    expect(router.push).toHaveBeenCalledWith('/me/settings');

    await fireEvent.press(screen.getByRole('button', { name: 'Post a spot' }));
    expect(router.navigate).toHaveBeenCalledWith('/post');
  });
});

describe('User Settings screen', () => {
  it('log out clears the session, calls POST /logout, and returns to Login', async () => {
    await render(<UserSettingsScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'log out' }));

    expect(getSession()).toBeNull();
    expect(router.replace).toHaveBeenCalledWith('/login');
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/logout`,
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ session_id: 'test-session' }) }),
    );
  });

  it('still logs out locally when the server cannot be reached', async () => {
    globalThis.fetch = jest.fn(async () => {
      throw new TypeError('Network request failed');
    }) as unknown as typeof fetch;
    await render(<UserSettingsScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'log out' }));

    expect(getSession()).toBeNull();
    expect(router.replace).toHaveBeenCalledWith('/login');
  });

  it('the back arrow pops back to Me', async () => {
    await render(<UserSettingsScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(router.back).toHaveBeenCalled();
  });
});

async function waitForReplace(path: string) {
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith(path));
}
