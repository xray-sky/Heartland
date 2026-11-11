import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen, waitFor, type RenderRouterResult } from 'expo-router/testing-library';
import { Alert } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { PLACEHOLDER_FOUND_SPOTS, PLACEHOLDER_POSTED_SPOTS } from '@/data/mockProfile';
import { API_BASE_URL } from '@/lib/api';
import { clearSession, getSession, setSession } from '@/lib/session';

// Drives the real routes in src/app through the Me tab's stack (Me → User Settings).
// The root layout is swapped for a bare one because the real one waits on font loading.
let router: RenderRouterResult;

const signedIn = { username: 'tester', sessionId: 'test-session', expires: '2099-01-01T00:00:00Z' };

function TestRootLayout() {
  return (
    <GestureHandlerRootView>
      <Stack screenOptions={{ headerShown: false }} />
    </GestureHandlerRootView>
  );
}

async function renderAt(initialUrl: string) {
  router = await renderRouter({ appDir: 'src/app', overrides: { _layout: TestRootLayout } }, { initialUrl });
}

async function openMe() {
  await renderAt('/me');
  expect(await screen.findByRole('heading', { name: 'tester' })).toBeOnTheScreen();
}

async function openSettings() {
  await openMe();
  await fireEvent.press(screen.getByRole('button', { name: 'User settings' }));
  expect(await screen.findByText('User Settings')).toBeOnTheScreen();
}

function expectMeTabSelected() {
  expect(screen.getByRole('tab', { name: 'Me' }).props.accessibilityState).toEqual({ selected: true });
}

function expectStamps(spots: { id: number }[]) {
  for (const spot of spots) {
    expect(screen.getByTestId(`stamp-${spot.id}`)).toBeOnTheScreen();
  }
}

describe('Me stack', () => {
  beforeEach(() => {
    setSession(signedIn);
    globalThis.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({}) }) as Response);
  });
  afterEach(() => clearSession());

  it('shows the username, stats and the Your Spots stamp book', async () => {
    await openMe();

    expect(screen.getByText('3 spots posted · 312 hearts')).toBeOnTheScreen();
    expectStamps(PLACEHOLDER_POSTED_SPOTS);
    expect(screen.getByRole('button', { name: 'Post a spot' })).toBeOnTheScreen();
    // 3 stamps + the Post a spot slot, filled out to three rows of three.
    expect(screen.getAllByTestId('stamp-slot-empty')).toHaveLength(5);
    expectMeTabSelected();
  });

  it('switches between Your Spots and Your Finds', async () => {
    await openMe();

    await fireEvent.press(screen.getByRole('button', { name: 'Your Finds' }));
    expectStamps(PLACEHOLDER_FOUND_SPOTS);
    for (const spot of PLACEHOLDER_POSTED_SPOTS) {
      expect(screen.queryByTestId(`stamp-${spot.id}`)).not.toBeOnTheScreen();
    }
    expect(screen.queryByRole('button', { name: 'Post a spot' })).not.toBeOnTheScreen();
    expect(screen.getAllByTestId('stamp-slot-empty')).toHaveLength(5);

    await fireEvent.press(screen.getByRole('button', { name: 'Your Spots' }));
    expectStamps(PLACEHOLDER_POSTED_SPOTS);
    expect(screen.getByRole('button', { name: 'Post a spot' })).toBeOnTheScreen();
  });

  it('Post a spot opens the Post tab', async () => {
    await openMe();

    await fireEvent.press(screen.getByRole('button', { name: 'Post a spot' }));
    await waitFor(() => expect(router.getPathname()).toBe('/post'));
  });

  it('the gear opens User Settings inside the Me tab, and Back returns to Me', async () => {
    await openSettings();

    expect(router.getPathname()).toBe('/me/settings');
    expectMeTabSelected();

    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(router.getPathname()).toBe('/me'));
    expectMeTabSelected();
  });

  it('change username, change password and report feedback say coming soon', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await openSettings();

    for (const label of ['change username', 'change password', 'report feedback']) {
      await fireEvent.press(screen.getByRole('button', { name: label }));
      expect(alert).toHaveBeenLastCalledWith('Coming soon', expect.any(String));
    }
    expect(router.getPathname()).toBe('/me/settings');
    alert.mockRestore();
  });

  it('log out clears the session, tells the server, and returns to Login', async () => {
    await openSettings();

    await fireEvent.press(screen.getByRole('button', { name: 'log out' }));

    expect(await screen.findByRole('button', { name: 'Log in' })).toBeOnTheScreen();
    expect(router.getPathname()).toBe('/login');
    expect(getSession()).toBeNull();
    expect(screen.queryByRole('tab', { name: 'Me' })).not.toBeOnTheScreen();
    expect(globalThis.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/logout`,
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ session_id: 'test-session' }) }),
    );
  });

  it('still logs out locally when the server cannot be reached', async () => {
    globalThis.fetch = jest.fn(async () => {
      throw new TypeError('Network request failed');
    }) as unknown as typeof fetch;
    await openSettings();

    await fireEvent.press(screen.getByRole('button', { name: 'log out' }));

    expect(await screen.findByRole('button', { name: 'Log in' })).toBeOnTheScreen();
    expect(getSession()).toBeNull();
  });
});
