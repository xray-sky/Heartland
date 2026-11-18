import { Redirect, Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor, within, type RenderRouterResult } from 'expo-router/testing-library';
import { Alert, type AlertButton } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { findHunt, huntDisplayName, mockNearbyResponse } from '@/data/mockHunts';
import { huntPhoto } from '@/lib/huntPhoto';
import { clearSession, setSession } from '@/lib/session';

// Drives the real routes in src/app through the Discover tab's nested stack.
// The root layout is swapped for a bare one because the real one waits on font loading.
// src/app/index.tsx sends everyone to /login without reading the session, so the tests
// stand in a gate that lets a signed-in player through to the tabs, as login.tsx does.
let router: RenderRouterResult;

const signedIn = { username: 'tester', sessionId: 'test-session', expires: '2099-01-01T00:00:00Z' };

function SignedInIndex() {
  return <Redirect href="/(tabs)" />;
}

function TestRootLayout() {
  return (
    <GestureHandlerRootView>
      <Stack screenOptions={{ headerShown: false }} />
    </GestureHandlerRootView>
  );
}

async function renderAt(initialUrl: string) {
  router = await renderRouter(
    { appDir: 'src/app', overrides: { _layout: TestRootLayout, index: SignedInIndex } },
    { initialUrl },
  );
}

// Already signed in (see beforeEach), so / goes straight to Discover, which loads POST /nearby.
// Install the URL-aware mock before rendering because Discover fetches on mount.
async function openNearbyHunts() {
  globalThis.fetch = jest.fn(async (input: string | URL | Request) => {
    const url = String(input);
    const body = url.endsWith('/nearby')
        ? mockNearbyResponse
        : url.endsWith('/begin')
          ? { start_time: '2026-01-01T00:00:00Z' }
          : url.endsWith('/verify')
            ? { elapsed_time: 10 }
            : { end_time: '2026-01-01T00:00:10Z', elapsed_time: 10 };

    return {
      ok: true,
      status: 200,
      json: async () => body,
    } as Response;
  }) as jest.MockedFunction<typeof fetch>;

  await renderAt('/');
  await screen.findByText('Hunts nearby');
  await fireEvent.press(await screen.findByRole('button', { name: 'Open hunts' }));
  expect(await screen.findByText('Nearby Hunts')).toBeOnTheScreen();
}

// Discover → Nearby Hunts → Start the hunt on the top card (Down under, id 31).
async function openActiveHunt() {
  await openNearbyHunts();
  await fireEvent.press(screen.getByRole('button', { name: 'Start the hunt' }));
  expect(await screen.findByText('Active Hunt')).toBeOnTheScreen();
  expect(router.getPathname()).toBe('/hunts/31');
}

// Presses Shuffle with Math.random stubbed to 0. The visible hunts are 31, 34, 21, and
// Fisher-Yates with every pick 0 turns them into 34, 21, 31.
async function pressShuffle() {
  const random = jest.spyOn(Math, 'random').mockReturnValue(0);
  try {
    await fireEvent.press(screen.getByRole('button', { name: 'Shuffle' }));
  } finally {
    random.mockRestore();
  }
}

function expectDiscoverTabSelected() {
  expect(screen.getByRole('tab', { name: 'Discover' }).props.accessibilityState).toEqual({ selected: true });
}

describe('Discover stack', () => {
  beforeEach(() => setSession(signedIn));
  afterEach(() => clearSession());

  it('pushes Nearby Hunts inside the Discover tab', async () => {
    await openNearbyHunts();

    expect(router.getPathname()).toBe('/hunts');
    expectDiscoverTabSelected();
  });

  it('returns to Discover from the back arrow', async () => {
    await openNearbyHunts();

    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expectDiscoverTabSelected();
  });

  it('returns to Discover when the Discover tab is pressed', async () => {
    await openNearbyHunts();

    await fireEvent.press(screen.getByRole('tab', { name: 'Discover' }));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expectDiscoverTabSelected();
  });

  it('shows Shuffle instead of Skip, and the swipe hint under the stack', async () => {
    await openNearbyHunts();

    expect(screen.getByRole('button', { name: 'Shuffle' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull();
    expect(screen.getByText('Swipe to see next')).toBeOnTheScreen();
  });

  it('Shuffle reorders the cards', async () => {
    await openNearbyHunts();
    const photo = (id: number) => `Photo of ${huntDisplayName(findHunt(String(id))!)}`;
    const order = () => screen.getAllByLabelText(/^Photo of /).map((image) => image.props.accessibilityLabel);
    // Back cards render first, so this reads bottom to top: 21, 34, then 31 on top.
    expect(order()).toEqual([photo(21), photo(34), photo(31)]);

    await pressShuffle();
    expect(order()).toEqual([photo(31), photo(21), photo(34)]);
    expect(screen.getByText('1 of 3')).toBeOnTheScreen();
  });

  it('Start the hunt opens Active Hunt for the top card inside the Discover tab', async () => {
    await openNearbyHunts();
    await pressShuffle();

    await fireEvent.press(screen.getByRole('button', { name: 'Start the hunt' }));
    expect(await screen.findByText('Active Hunt')).toBeOnTheScreen();
    expect(router.getPathname()).toBe('/hunts/34');
    expectDiscoverTabSelected();
  });

  it('Found it! verifies the device location before opening the found screen', async () => {
    await openActiveHunt();

    await fireEvent.press(screen.getByRole('button', { name: 'Found it!' }));
    expect(await screen.findByText('You found it!')).toBeOnTheScreen();
    expect(router.getPathname()).toBe('/hunts/31/found');
    expectDiscoverTabSelected();
    expect(globalThis.fetch).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/verify$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          session_id: 'test-session',
          latitude: 47.6553,
          longitude: -122.3035,
        }),
      }),
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Back to Discover' }));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
  });

  it('stays on the active hunt when the server says the location is incorrect', async () => {
    const alert = jest.spyOn(Alert, 'alert');
    await openActiveHunt();
    (globalThis.fetch as jest.Mock).mockImplementationOnce(async () => ({
      ok: false,
      status: 404,
      json: async () => ({ message: 'Keep looking. It is nearby.' }),
    }));

    await fireEvent.press(screen.getByRole('button', { name: 'Found it!' }));
    await waitFor(() => expect(alert).toHaveBeenCalledWith('Not there yet', 'Keep looking. It is nearby.'));
    expect(router.getPathname()).toBe('/hunts/31');
    alert.mockRestore();
  });

  it('Abandon Hunt asks first; Cancel stays, Abandon returns to Discover', async () => {
    const alert = jest.spyOn(Alert, 'alert');
    await openActiveHunt();

    // Presses the named button in the most recent confirmation.
    const choose = async (text: string) => {
      const buttons = alert.mock.lastCall?.[2] as AlertButton[];
      await act(async () => buttons.find((b) => b.text === text)?.onPress?.());
    };

    await fireEvent.press(screen.getByRole('button', { name: 'Abandon Hunt' }));
    expect(alert).toHaveBeenLastCalledWith('Abandon this hunt?', undefined, expect.any(Array));
    await choose('Cancel');
    expect(router.getPathname()).toBe('/hunts/31');

    await fireEvent.press(screen.getByRole('button', { name: 'Abandon Hunt' }));
    await choose('Abandon');
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expectDiscoverTabSelected();
    alert.mockRestore();
  });

  it('shows "Hunt not found" for an unknown id, with a way back to Discover', async () => {
    await renderAt('/hunts/999');

    expect(await screen.findByText('Hunt not found')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Back to Discover' }));
    await waitFor(() => expect(router.getPathname()).toBe('/'));
  });

  it('Found It reveals the postcard of the hunt that was started', async () => {
    await openNearbyHunts();
    // Shuffle so the hunt started isn't the first one, and a wrong lookup can't pass by accident.
    await pressShuffle();
    await fireEvent.press(screen.getByRole('button', { name: 'Start the hunt' }));
    expect(await screen.findByText('Active Hunt')).toBeOnTheScreen();
    const started = findHunt(router.getPathname().split('/').pop())!;
    expect(started.id).toBe(34);

    await fireEvent.press(screen.getByRole('button', { name: 'Found it!' }));
    const card = within(await screen.findByTestId('found-postcard'));
    const name = huntDisplayName(started);

    expect(card.getByText(name)).toBeOnTheScreen();
    expect(card.getByText(`by ${started.submitter}`)).toBeOnTheScreen();
    expect(card.getByText('Found!')).toBeOnTheScreen();
    expect(card.getByLabelText(`Photo of ${name}`).props.source).toEqual(huntPhoto(started.photoUri));
  });
});

describe('Login gate', () => {
  it('sends a logged-out player from / to Login', async () => {
    router = await renderRouter({ appDir: 'src/app', overrides: { _layout: TestRootLayout } }, { initialUrl: '/' });

    expect(await screen.findByText('Log in')).toBeOnTheScreen();
    expect(router.getPathname()).toBe('/login');
    expect(screen.queryByRole('tab', { name: 'Discover' })).not.toBeOnTheScreen();
  });
});
