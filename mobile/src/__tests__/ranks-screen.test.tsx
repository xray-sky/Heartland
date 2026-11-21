import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import RanksScreen from '@/app/(tabs)/ranks';
import { ApiError, getHunterLeaderboard, getSpotLeaderboard, type Hunt } from '@/lib/api';
import { clearSession, getSession, setSession } from '@/lib/session';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), navigate: jest.fn(), back: jest.fn() },
}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  getHunterLeaderboard: jest.fn(),
  getSpotLeaderboard: jest.fn(),
}));

const mockHunters = getHunterLeaderboard as jest.MockedFunction<typeof getHunterLeaderboard>;
const mockSpots = getSpotLeaderboard as jest.MockedFunction<typeof getSpotLeaderboard>;

const signedIn = { username: 'tester', sessionId: 'test-session', expires: '2099-01-01T00:00:00Z' };

const SPOTS: Hunt[] = [
  { id: 7, name: 'Gas Works', photoUri: 'https://bucket/gas.jpg', hearts: 90, submitter: 'maya_r' },
  { id: 9, name: '', photoUri: '', hearts: 4, submitter: 'tester' },
];

beforeEach(() => {
  jest.clearAllMocks();
  setSession(signedIn);
  mockHunters.mockResolvedValue([
    { username: 'maya_r', score: 12 },
    { username: 'tester', score: 3 },
  ]);
  mockSpots.mockResolvedValue(SPOTS);
});
afterEach(() => clearSession());

describe('Ranks screen', () => {
  it('loads the top 5 of each board and shows the explorers first', async () => {
    await render(<RanksScreen />);

    expect(await screen.findByText('maya_r')).toBeOnTheScreen();
    expect(screen.getByText('12 spots found')).toBeOnTheScreen();
    expect(mockHunters).toHaveBeenCalledWith(signedIn, 5);
    expect(mockSpots).toHaveBeenCalledWith(signedIn, 5);
  });

  it('shows spots with their submitter, hearts and photo', async () => {
    await render(<RanksScreen />);
    await fireEvent.press(await screen.findByRole('tab', { name: 'Spots' }));

    expect(screen.getByText('Gas Works')).toBeOnTheScreen();
    expect(screen.getByText('posted by maya_r')).toBeOnTheScreen();
    expect(screen.getByText('90')).toBeOnTheScreen();
    expect(screen.getByText('Untitled spot')).toBeOnTheScreen();
    // Only the spot with a photo gets an image.
    const photos = screen.getAllByTestId('leaderboard-photo');
    expect(photos).toHaveLength(1);
    expect(photos[0].props.source).toEqual({ uri: 'https://bucket/gas.jpg' });
  });

  it('still shows Explorers when the Spots board fails, and Spots gets its own error and Retry', async () => {
    mockSpots.mockRejectedValueOnce(new ApiError('Could not load the leaderboard.', 500));
    await render(<RanksScreen />);

    expect(await screen.findByText('maya_r')).toBeOnTheScreen();
    expect(screen.queryByText('Could not load the leaderboard.')).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('tab', { name: 'Spots' }));
    expect(screen.getByText('Could not load the leaderboard.')).toBeOnTheScreen();
    expect(router.replace).not.toHaveBeenCalled();

    // Retry reloads only the Spots board.
    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Gas Works')).toBeOnTheScreen();
    expect(mockSpots).toHaveBeenCalledTimes(2);
    expect(mockHunters).toHaveBeenCalledTimes(1);
  });

  it('still shows Spots when the Explorers board fails', async () => {
    mockHunters.mockRejectedValueOnce(new ApiError('Unable to connect to the Heartland server.', 0));
    await render(<RanksScreen />);

    expect(await screen.findByText('Unable to connect to the Heartland server.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('tab', { name: 'Spots' }));
    expect(screen.getByText('Gas Works')).toBeOnTheScreen();
  });

  it('shows "No spots ranked yet" (not an error) when the Spots board has no valid rows', async () => {
    mockSpots.mockResolvedValue([]);
    await render(<RanksScreen />);

    await fireEvent.press(await screen.findByRole('tab', { name: 'Spots' }));
    expect(screen.getByText('No spots ranked yet.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeOnTheScreen();
  });

  it("with the live server's { username, score } Spots rows, shows the empty state, not an error", async () => {
    // Real getSpotLeaderboard over a mocked fetch, as on device.
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { getSpotLeaderboard: realGetSpotLeaderboard } = jest.requireActual<typeof import('@/lib/api')>('@/lib/api');
    mockSpots.mockImplementation(realGetSpotLeaderboard);
    globalThis.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ leaders: [{ username: 'maya_r', score: 12 }] }),
    })) as unknown as typeof fetch;
    await render(<RanksScreen />);

    await fireEvent.press(await screen.findByRole('tab', { name: 'Spots' }));
    expect(await screen.findByText('No spots ranked yet.')).toBeOnTheScreen();
    expect(screen.queryByText(/invalid/)).not.toBeOnTheScreen();
    warn.mockRestore();
  });

  it('without a session, says to log in on both boards', async () => {
    clearSession();
    await render(<RanksScreen />);

    expect(screen.getByText('Log in to view the leaderboard.')).toBeOnTheScreen();
    expect(mockHunters).not.toHaveBeenCalled();
    expect(mockSpots).not.toHaveBeenCalled();
  });

  it('sends an expired session back to Login', async () => {
    mockHunters.mockRejectedValueOnce(new ApiError('Session expired for uid 4', 401));
    await render(<RanksScreen />);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(getSession()).toBeNull();
  });
});
