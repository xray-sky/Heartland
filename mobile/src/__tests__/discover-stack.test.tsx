import { Redirect, Stack, router as expoRouter } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor, within, type RenderRouterResult } from 'expo-router/testing-library';
import { Alert, type AlertButton } from 'react-native';
import { GestureHandlerRootView, State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import * as Location from 'expo-location';

import { findHunt, huntDisplayName, mockNearbyResponse, setNearbyResponse } from '@/data/mockHunts';
import { huntStack } from '@/constants/theme';
import { API_BASE_URL } from '@/lib/api';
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

// A fake server: one handler per endpoint, called with the parsed JSON body.
type Reply = { status?: number; body?: unknown };
type Handler = (body: Record<string, unknown>) => Reply | Promise<Reply>;
let fetchMock: jest.Mock;

function mockServer(overrides: Record<string, Handler> = {}) {
  const handlers: Record<string, Handler> = {
    '/nearby': () => ({ body: mockNearbyResponse }),
    '/begin': () => ({ body: { start_time: 1_700_000_000_000 } }),
    '/verify': () => ({ body: { end_time: 1_700_000_125_000, elapsed: 125 } }),
    '/abandon': () => ({ body: { end_time: 1_700_000_030_000, elapsed: 30 } }),
    '/heart': () => ({ body: {} }),
    ...overrides,
  };
  fetchMock = jest.fn(async (url: string, init?: RequestInit) => {
    const handler = handlers[url.replace(API_BASE_URL, '')];
    const reply = handler == null ? { status: 500, body: { message: `No mock for ${url}` } } : await handler(JSON.parse(String(init?.body ?? '{}')));
    const status = reply.status ?? 200;
    return { ok: status >= 200 && status < 300, status, json: async () => reply.body } as Response;
  });
  globalThis.fetch = fetchMock as unknown as typeof fetch;
}

// JSON bodies sent to one endpoint, in order.
function sentTo(path: string): Record<string, unknown>[] {
  return fetchMock.mock.calls
    .filter(([url]) => url === `${API_BASE_URL}${path}`)
    .map(([, init]) => JSON.parse(String((init as RequestInit).body)));
}

// Presses the named button in the most recent Alert.
async function chooseInAlert(alert: jest.SpyInstance, text: string) {
  const buttons = alert.mock.lastCall?.[2] as AlertButton[];
  const button = buttons.find((b) => b.text === text);
  expect(button).toBeDefined();
  await act(async () => button?.onPress?.());
}

async function renderAt(initialUrl: string) {
  router = await renderRouter(
    { appDir: 'src/app', overrides: { _layout: TestRootLayout, index: SignedInIndex } },
    { initialUrl },
  );
}

// Already signed in (see beforeEach), so / goes straight to Discover, which loads POST /nearby.
// The server mock (beforeEach, or mockServer in the test) must be in place before rendering.
async function openNearbyHunts() {
  await renderAt('/');
  await screen.findByRole('heading', { name: 'Discover' });
  await act(async () => expoRouter.push('/hunts'));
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

// Swipes the top card of the only stack on screen, either way (both move on to the next hunt).
async function swipeTopCard(direction: 'left' | 'right') {
  const distance = (direction === 'left' ? -1 : 1) * (huntStack.swipeThreshold + 50);
  await act(async () => {
    fireGestureHandler(getByGestureTestId('top-card'), [
      { state: State.BEGAN, translationX: 0, velocityX: 0 },
      { state: State.ACTIVE, translationX: distance, velocityX: 0 },
      { state: State.END, translationX: distance, velocityX: 0 },
    ]);
  });
}

// Name of the hunt on top: the last card rendered.
function topCardName() {
  return screen.getAllByLabelText(/^Photo of /).at(-1)?.props.accessibilityLabel.replace('Photo of ', '');
}

function expectDiscoverTabSelected() {
  expect(screen.getByRole('tab', { name: 'Discover' }).props.accessibilityState).toEqual({ selected: true });
}

describe('Discover stack', () => {
  beforeEach(() => {
    setSession(signedIn);
    setNearbyResponse(null);
    mockServer();
  });
  afterEach(() => clearSession());

  it('shows the postcard stack directly on Discover', async () => {
    await renderAt('/');

    expect(await screen.findByRole('heading', { name: 'Discover' })).toBeOnTheScreen();
    expect(await screen.findByText('Down under')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Shuffle' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull();
    expect(screen.getByText('swipe ↔ to see next')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Previous card' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Start the hunt' })).toBeOnTheScreen();
    expect(screen.queryByText('Hunts nearby')).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Open hunts' })).not.toBeOnTheScreen();
    expect(router.getPathname()).toBe('/');
    expectDiscoverTabSelected();
  });

  it('the location banner shows the area from the position Discover already has', async () => {
    jest.mocked(Location.requestForegroundPermissionsAsync).mockClear();
    jest.mocked(Location.getCurrentPositionAsync).mockClear();
    jest.mocked(Location.reverseGeocodeAsync).mockResolvedValueOnce([
      { district: 'Fremont', city: 'Seattle' } as Location.LocationGeocodedAddress,
    ]);
    await renderAt('/');

    expect(await screen.findByLabelText('You are in Fremont, Seattle')).toBeOnTheScreen();
    expect(screen.getByText('Fremont, Seattle')).toBeOnTheScreen();
    expect(screen.queryByText('University District, Seattle')).toBeNull();
    // One permission request and one fix, shared by the hunts and the banner.
    expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(Location.getCurrentPositionAsync).toHaveBeenCalledTimes(1);
    expect(Location.reverseGeocodeAsync).toHaveBeenLastCalledWith({ latitude: 47.6553, longitude: -122.3035 });
  });

  it('the location banner says "Location off" when access is denied', async () => {
    jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValueOnce({ status: 'denied' } as Location.LocationPermissionResponse);
    await renderAt('/');

    expect(await screen.findByText('Location off')).toBeOnTheScreen();
    expect(screen.getByText('Location access is needed to show nearby hunts.')).toBeOnTheScreen();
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
    expect(screen.getByText('swipe ↔ to see next')).toBeOnTheScreen();
  });

  it('on Discover, a swipe either way moves on, and Previous card goes back through the history', async () => {
    await renderAt('/');
    const name = (id: number) => huntDisplayName(findHunt(String(id))!);
    await screen.findByText('1 of 3');
    expect(topCardName()).toBe(name(31));

    await swipeTopCard('left');
    expect(await screen.findByText('2 of 3')).toBeOnTheScreen();
    expect(topCardName()).toBe(name(34));
    // Once there's a card to go back to, the button replaces the hint.
    expect(screen.queryByText('swipe ↔ to see next')).toBeNull();
    await swipeTopCard('right');
    expect(await screen.findByText('3 of 3')).toBeOnTheScreen();
    expect(topCardName()).toBe(name(21));

    await fireEvent.press(screen.getByRole('button', { name: 'Previous card' }));
    expect(await screen.findByText('2 of 3')).toBeOnTheScreen();
    expect(topCardName()).toBe(name(34));
    await fireEvent.press(screen.getByRole('button', { name: 'Previous card' }));
    expect(await screen.findByText('1 of 3')).toBeOnTheScreen();
    expect(topCardName()).toBe(name(31));

    // Back at the top of the stack: the hint returns.
    expect(screen.queryByRole('button', { name: 'Previous card' })).toBeNull();
    expect(screen.getByText('swipe ↔ to see next')).toBeOnTheScreen();
  });

  it('on Discover, tapping the top postcard starts its hunt', async () => {
    await renderAt('/');
    await screen.findByText('1 of 3');
    await swipeTopCard('left');
    expect(await screen.findByText('2 of 3')).toBeOnTheScreen();

    await act(async () => {
      fireGestureHandler(getByGestureTestId('top-card-tap'), [{ state: State.BEGAN }, { state: State.ACTIVE }, { state: State.END }]);
    });
    expect(await screen.findByText('Active Hunt')).toBeOnTheScreen();
    expect(router.getPathname()).toBe('/hunts/34');
    expect(sentTo('/begin')).toEqual([{ session_id: 'test-session', location_id: 34 }]);
  });

  it('on Discover, Shuffle reorders the cards and starts from the top', async () => {
    await renderAt('/');
    const name = (id: number) => huntDisplayName(findHunt(String(id))!);
    await screen.findByText('1 of 3');
    await swipeTopCard('left');
    expect(await screen.findByText('2 of 3')).toBeOnTheScreen();

    // Remaining from the top: 34, 21, 31. Every pick 0 turns them into 21, 31, 34.
    await pressShuffle();
    expect(screen.getByText('1 of 3')).toBeOnTheScreen();
    expect(topCardName()).toBe(name(21));
    // A fresh history: nothing to go back to.
    expect(screen.queryByRole('button', { name: 'Previous card' })).toBeNull();
    expect(screen.getByText('swipe ↔ to see next')).toBeOnTheScreen();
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
    await openActiveHunt();
    mockServer({ '/verify': () => ({ status: 404, body: { message: 'Keep looking. It is nearby.' } }) });

    await fireEvent.press(screen.getByRole('button', { name: 'Found it!' }));
    expect(await screen.findByText("Keep looking, you're not close enough yet")).toBeOnTheScreen();
    expect(router.getPathname()).toBe('/hunts/31');
  });

  it('Active Hunt shows the map around where the hunt was started', async () => {
    await openActiveHunt();

    const map = await screen.findByTestId('map-view');
    expect(map.props.showsUserLocation).toBe(true);
    expect(map.props.initialRegion).toMatchObject({ latitude: 47.6553, longitude: -122.3035 });
    expect(screen.getByTestId('map-circle').props.center).toEqual({ latitude: 47.6553, longitude: -122.3035 });
  });

  it('Abandon Hunt asks first; Cancel stays, Abandon returns to Discover', async () => {
    const alert = jest.spyOn(Alert, 'alert');
    await openActiveHunt();

    const choose = (text: string) => chooseInAlert(alert, text);

    await fireEvent.press(screen.getByRole('button', { name: 'Abandon Hunt' }));
    expect(alert).toHaveBeenLastCalledWith('Abandon this hunt?', undefined, expect.any(Array));
    await choose('Cancel');
    expect(router.getPathname()).toBe('/hunts/31');
    expect(sentTo('/abandon')).toEqual([]);

    await fireEvent.press(screen.getByRole('button', { name: 'Abandon Hunt' }));
    await choose('Abandon');
    await waitFor(() => expect(router.getPathname()).toBe('/'));
    expect(sentTo('/abandon')).toEqual([{ session_id: 'test-session' }]);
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

describe('Hunt flow (begin, abandon, verify, heart)', () => {
  let alert: jest.SpyInstance;

  beforeEach(() => {
    setSession(signedIn);
    setNearbyResponse(null);
    mockServer();
    alert = jest.spyOn(Alert, 'alert');
  });
  afterEach(() => {
    alert.mockRestore();
    clearSession();
  });

  // From Active Hunt back to Nearby Hunts, as a player would: Discover tab, then Open hunts.
  async function backToNearbyHunts() {
    await fireEvent.press(screen.getByRole('tab', { name: 'Discover' }));
    await act(async () => expoRouter.push('/hunts'));
    expect(await screen.findByText('Nearby Hunts')).toBeOnTheScreen();
  }

  it('Start the hunt calls /begin with the top hunt, then opens Active Hunt', async () => {
    await openActiveHunt();

    expect(sentTo('/begin')).toEqual([{ session_id: 'test-session', location_id: 31 }]);
  });

  it('shows "Starting..." and ignores more presses while /begin is in flight', async () => {
    let finish: (reply: Reply) => void = () => {};
    mockServer({ '/begin': () => new Promise<Reply>((resolve) => (finish = resolve)) });
    await openNearbyHunts();

    await fireEvent.press(screen.getByRole('button', { name: 'Start the hunt' }));
    const starting = await screen.findByRole('button', { name: 'Starting...' });
    expect(starting).toBeDisabled();
    await fireEvent.press(starting);
    expect(sentTo('/begin')).toHaveLength(1);

    await act(async () => finish({ body: { start_time: 1 } }));
    await waitFor(() => expect(router.getPathname()).toBe('/hunts/31'));
  });

  it('does not call /begin when location access is denied', async () => {
    await openNearbyHunts();
    jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValueOnce({ status: 'denied' } as never);

    await fireEvent.press(screen.getByRole('button', { name: 'Start the hunt' }));
    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith('Location access required', 'Allow location access to start this hunt.'),
    );
    expect(sentTo('/begin')).toEqual([]);
    expect(router.getPathname()).toBe('/hunts');
    expect(screen.getByRole('button', { name: 'Start the hunt' })).toBeEnabled();
  });

  it('does not call /begin when the location fix fails', async () => {
    await openNearbyHunts();
    jest.mocked(Location.getCurrentPositionAsync).mockRejectedValueOnce(new Error('no fix'));

    await fireEvent.press(screen.getByRole('button', { name: 'Start the hunt' }));
    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith('Unable to get location', 'Could not determine your location. The hunt was not started.'),
    );
    expect(sentTo('/begin')).toEqual([]);
  });

  it('does not open Active Hunt when /begin fails', async () => {
    mockServer({ '/begin': () => ({ status: 500, body: { message: 'Database fault.' } }) });
    await openNearbyHunts();

    await fireEvent.press(screen.getByRole('button', { name: 'Start the hunt' }));
    await waitFor(() => expect(alert).toHaveBeenCalledWith("Couldn't start this hunt", 'Database fault.'));
    expect(router.getPathname()).toBe('/hunts');
  });

  it(`418 on a hunt already found says "You've already found this spot"`, async () => {
    mockServer({ '/begin': () => ({ status: 418, body: { message: "can't re-start completed search at location 31" } }) });
    await openNearbyHunts();

    await fireEvent.press(screen.getByRole('button', { name: 'Start the hunt' }));
    await waitFor(() => expect(alert).toHaveBeenCalledWith("You've already found this spot"));
    expect(router.getPathname()).toBe('/hunts');
  });

  it(`418 on the player's own spot says "This is your own spot"`, async () => {
    // The top card (Down under) was posted by maya_r.
    setSession({ ...signedIn, username: 'maya_r' });
    mockServer({ '/begin': () => ({ status: 418, body: { message: "can't re-start completed search at location 31" } }) });
    await openNearbyHunts();

    await fireEvent.press(screen.getByRole('button', { name: 'Start the hunt' }));
    await waitFor(() => expect(alert).toHaveBeenCalledWith('This is your own spot'));
  });

  it(`418 "Can't search own location" (Ray's branch) also says "This is your own spot"`, async () => {
    mockServer({ '/begin': () => ({ status: 418, body: { message: "Can't search own location 31" } }) });
    await openNearbyHunts();

    await fireEvent.press(screen.getByRole('button', { name: 'Start the hunt' }));
    await waitFor(() => expect(alert).toHaveBeenCalledWith('This is your own spot'));
  });

  describe('already on another hunt', () => {
    // Starts hunt 31, goes back, shuffles so 34 is on top, and presses Start the hunt.
    // The server replies as main does: 418 with the *requested* id as the message.
    async function startSecondHunt() {
      await openActiveHunt();
      mockServer({ '/begin': (body) => ({ status: 418, body: { message: String(body.location_id) } }) });
      await backToNearbyHunts();
      await pressShuffle();
      // Somewhere else now, so Resume can be told apart from a fresh start.
      jest.mocked(Location.getCurrentPositionAsync).mockResolvedValueOnce({
        coords: { latitude: 47.7, longitude: -122.4 },
      } as never);
      await fireEvent.press(screen.getByRole('button', { name: 'Start the hunt' }));
      await waitFor(() =>
        expect(alert).toHaveBeenLastCalledWith(
          "You're already on a hunt",
          'Resume it, or abandon it to start this one?',
          expect.any(Array),
        ),
      );
      expect(router.getPathname()).toBe('/hunts');
    }

    it('Resume opens the hunt already in progress', async () => {
      await startSecondHunt();

      await chooseInAlert(alert, 'Resume');
      await waitFor(() => expect(router.getPathname()).toBe('/hunts/31'));
      expect(sentTo('/abandon')).toEqual([]);
      // The map is still centred where hunt 31 was started.
      expect((await screen.findByTestId('map-view')).props.initialRegion).toMatchObject({
        latitude: 47.6553,
        longitude: -122.3035,
      });
    });

    it('"Abandon it and start this one" abandons, begins the new hunt and opens it', async () => {
      await startSecondHunt();
      mockServer();

      await chooseInAlert(alert, 'Abandon it and start this one');
      await waitFor(() => expect(router.getPathname()).toBe('/hunts/34'));
      expect(sentTo('/abandon')).toEqual([{ session_id: 'test-session' }]);
      expect(sentTo('/begin')).toEqual([{ session_id: 'test-session', location_id: 34 }]);
      // The new hunt's circle is around where it was started.
      expect((await screen.findByTestId('map-view')).props.initialRegion).toMatchObject({
        latitude: 47.7,
        longitude: -122.4,
      });
    });

    it('Cancel stays on Nearby Hunts', async () => {
      await startSecondHunt();

      await chooseInAlert(alert, 'Cancel');
      expect(router.getPathname()).toBe('/hunts');
      expect(sentTo('/abandon')).toEqual([]);
    });

    it('offers only Abandon when the app does not know which hunt is in progress', async () => {
      // e.g. a hunt started before this sign-in.
      mockServer({ '/begin': (body) => ({ status: 418, body: { message: String(body.location_id) } }) });
      await openNearbyHunts();

      await fireEvent.press(screen.getByRole('button', { name: 'Start the hunt' }));
      await waitFor(() =>
        expect(alert).toHaveBeenLastCalledWith("You're already on a hunt", 'Abandon it to start this one?', expect.any(Array)),
      );
      const labels = (alert.mock.lastCall?.[2] as AlertButton[]).map((b) => b.text);
      expect(labels).toEqual(['Cancel', 'Abandon it and start this one']);
    });
  });

  it('Abandon stays on Active Hunt and says so when /abandon fails', async () => {
    await openActiveHunt();
    mockServer({ '/abandon': () => ({ status: 500, body: { message: 'Database fault.' } }) });

    await fireEvent.press(screen.getByRole('button', { name: 'Abandon Hunt' }));
    await chooseInAlert(alert, 'Abandon');
    await waitFor(() => expect(alert).toHaveBeenLastCalledWith("Couldn't abandon this hunt", 'Database fault.'));
    expect(router.getPathname()).toBe('/hunts/31');
  });

  it('Found it! sends a high-accuracy GPS fix to /verify', async () => {
    await openActiveHunt();

    await fireEvent.press(screen.getByRole('button', { name: 'Found it!' }));
    expect(await screen.findByText('You found it!')).toBeOnTheScreen();
    expect(Location.getCurrentPositionAsync).toHaveBeenLastCalledWith({ accuracy: Location.Accuracy.Highest });
    expect(sentTo('/verify')).toEqual([{ session_id: 'test-session', latitude: 47.6553, longitude: -122.3035 }]);
  });

  it('Found it! shows "Checking..." while /verify runs', async () => {
    await openActiveHunt();
    let finish: (reply: Reply) => void = () => {};
    mockServer({ '/verify': () => new Promise<Reply>((resolve) => (finish = resolve)) });

    await fireEvent.press(screen.getByRole('button', { name: 'Found it!' }));
    expect(await screen.findByRole('button', { name: 'Checking...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Abandon Hunt' })).toBeDisabled();

    await act(async () => finish({ body: { end_time: 1, elapsed: 5 } }));
    expect(await screen.findByText('You found it!')).toBeOnTheScreen();
  });

  it('404 from /verify says "Keep looking" and stays on Active Hunt', async () => {
    await openActiveHunt();
    mockServer({ '/verify': () => ({ status: 404, body: { message: "Keep looking. It's around here somewhere." } }) });

    await fireEvent.press(screen.getByRole('button', { name: 'Found it!' }));
    expect(await screen.findByText("Keep looking, you're not close enough yet")).toBeOnTheScreen();
    expect(router.getPathname()).toBe('/hunts/31');
    expect(screen.getByRole('button', { name: 'Found it!' })).toBeEnabled();
  });

  it('asks for location access instead of calling /verify when it is denied', async () => {
    await openActiveHunt();
    jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValueOnce({ status: 'denied' } as never);

    await fireEvent.press(screen.getByRole('button', { name: 'Found it!' }));
    expect(await screen.findByText('Location access is needed to check that you found it.')).toBeOnTheScreen();
    expect(sentTo('/verify')).toEqual([]);
  });

  it('200 from /verify opens Found It with the time taken, and no false "will see" claim', async () => {
    await openActiveHunt();

    await fireEvent.press(screen.getByRole('button', { name: 'Found it!' }));
    expect(await screen.findByText("You found maya_r's spot in 2m 05s.")).toBeOnTheScreen();
    expect(router.getPathname()).toBe('/hunts/31/found');
    expect(screen.queryByText(/will see/)).not.toBeOnTheScreen();
  });

  it('after a find, the hunt is no longer "in progress" for the next Start', async () => {
    await openActiveHunt();
    await fireEvent.press(screen.getByRole('button', { name: 'Found it!' }));
    expect(await screen.findByText('You found it!')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Back to Discover' }));
    await act(async () => expoRouter.push('/hunts'));
    await pressShuffle();
    await fireEvent.press(await screen.findByRole('button', { name: 'Start the hunt' }));
    await waitFor(() => expect(router.getPathname()).toBe('/hunts/34'));
  });

  // Likes shown on the Found It postcard.
  function likesOnPostcard() {
    return within(screen.getByTestId('found-postcard')).getByText(/ likes$/).props.children.join('');
  }

  it('the heart fills and the count goes up before /heart answers, then stays hearted', async () => {
    await openActiveHunt();
    await fireEvent.press(screen.getByRole('button', { name: 'Found it!' }));
    const hearts = findHunt('31')!.hearts;
    expect(await screen.findByTestId('found-postcard')).toBeOnTheScreen();
    expect(likesOnPostcard()).toBe(`${hearts} likes`);
    let answer: (reply: Reply) => void = () => {};
    mockServer({ '/heart': () => new Promise<Reply>((resolve) => (answer = resolve)) });

    await fireEvent.press(screen.getByRole('button', { name: 'Heart it' }));
    // Still waiting on the server, but already hearted.
    expect(screen.getByRole('button', { name: 'Hearted' })).toBeDisabled();
    expect(screen.getByTestId('heart-filled')).toBeOnTheScreen();
    expect(likesOnPostcard()).toBe(`${hearts + 1} likes`);

    await act(async () => answer({ body: {} }));
    expect(screen.getByRole('button', { name: 'Hearted' })).toBeDisabled();
    expect(likesOnPostcard()).toBe(`${hearts + 1} likes`);
    expect(sentTo('/heart')).toEqual([{ session_id: 'test-session', location_id: 31 }]);
  });

  it('one heart per visit: pressing again sends nothing', async () => {
    await openActiveHunt();
    await fireEvent.press(screen.getByRole('button', { name: 'Found it!' }));

    await fireEvent.press(await screen.findByRole('button', { name: 'Heart it' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Hearted' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Hearted' }));
    expect(sentTo('/heart')).toHaveLength(1);
  });

  it('rolls the heart and count back and shows the error when /heart fails', async () => {
    await openActiveHunt();
    await fireEvent.press(screen.getByRole('button', { name: 'Found it!' }));
    const hearts = findHunt('31')!.hearts;
    let answer: (reply: Reply) => void = () => {};
    mockServer({ '/heart': () => new Promise<Reply>((resolve) => (answer = resolve)) });

    await fireEvent.press(await screen.findByRole('button', { name: 'Heart it' }));
    expect(likesOnPostcard()).toBe(`${hearts + 1} likes`);

    await act(async () => answer({ status: 418, body: { message: 'Must have completed the search to have heart.' } }));
    expect(await screen.findByText('Must have completed the search to have heart.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Heart it' })).toBeEnabled();
    expect(screen.getByTestId('heart-empty')).toBeOnTheScreen();
    expect(likesOnPostcard()).toBe(`${hearts} likes`);

    // And it can be tried again.
    mockServer();
    await fireEvent.press(screen.getByRole('button', { name: 'Heart it' }));
    expect(await screen.findByRole('button', { name: 'Hearted' })).toBeDisabled();
    expect(screen.queryByText('Must have completed the search to have heart.')).toBeNull();
  });

  it('shows "Hunt not found" rather than mock data when there is no /nearby response yet', async () => {
    await renderAt('/hunts/31');

    expect(await screen.findByText('Hunt not found')).toBeOnTheScreen();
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
