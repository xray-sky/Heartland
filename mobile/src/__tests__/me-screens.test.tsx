import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import MeScreen from '@/app/(tabs)/me/index';
import UserSettingsScreen from '@/app/(tabs)/me/settings';
import { PLACEHOLDER_FOUND_SPOTS, PLACEHOLDER_POSTED_SPOTS } from '@/data/mockProfile';
import { API_BASE_URL } from '@/lib/api';
import { clearSession, getSession, setSession } from '@/lib/session';

// Screen-level tests with a mocked router. me-stack.test.tsx covers the same flows
// through the real routes with renderRouter.
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), navigate: jest.fn(), back: jest.fn() },
}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

const signedIn = { username: 'tester', sessionId: 'test-session', expires: '2099-01-01T00:00:00Z' };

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

beforeEach(() => {
  jest.clearAllMocks();
  setSession(signedIn);
  globalThis.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({}) }) as Response);
});
afterEach(() => clearSession());

describe('Me screen', () => {
  it('shows the username and stats', async () => {
    await render(<MeScreen />);

    expect(await screen.findByRole('heading', { name: 'tester' })).toBeOnTheScreen();
    expect(screen.getByText('3 spots posted · 312 hearts')).toBeOnTheScreen();
  });

  it('the toggle switches between Your Spots and Your Finds', async () => {
    await render(<MeScreen />);
    await screen.findByRole('heading', { name: 'tester' });

    expectStamps(PLACEHOLDER_POSTED_SPOTS, true);
    expect(screen.getByRole('button', { name: 'Post a spot' })).toBeOnTheScreen();
    expect(screen.getAllByTestId('stamp-slot-empty')).toHaveLength(5);

    await fireEvent.press(screen.getByRole('button', { name: 'Your Finds' }));
    expectStamps(PLACEHOLDER_POSTED_SPOTS, false);
    expectStamps(PLACEHOLDER_FOUND_SPOTS, true);
    expect(screen.queryByRole('button', { name: 'Post a spot' })).not.toBeOnTheScreen();
    expect(screen.getAllByTestId('stamp-slot-empty')).toHaveLength(5);

    await fireEvent.press(screen.getByRole('button', { name: 'Your Spots' }));
    expectStamps(PLACEHOLDER_POSTED_SPOTS, true);
    expectStamps(PLACEHOLDER_FOUND_SPOTS, false);
  });

  it('the gear opens User Settings and Post a spot opens the Post tab', async () => {
    await render(<MeScreen />);
    await screen.findByRole('heading', { name: 'tester' });

    await fireEvent.press(screen.getByRole('button', { name: 'User settings' }));
    expect(router.push).toHaveBeenCalledWith('/me/settings');

    await fireEvent.press(screen.getByRole('button', { name: 'Post a spot' }));
    expect(router.navigate).toHaveBeenCalledWith('/post');
  });
});

describe('User Settings screen', () => {
  it('log out clears the session, tells the server, and returns to Login', async () => {
    await render(<UserSettingsScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'log out' }));

    expect(getSession()).toBeNull();
    expect(router.replace).toHaveBeenCalledWith('/login');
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
