import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen, waitFor, type RenderRouterResult } from 'expo-router/testing-library';
import { Alert } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { API_BASE_URL, getPostedSpots, submitSpot, type Hunt } from '@/lib/api';
import { clearSession, getSession, setSession } from '@/lib/session';

// Drives the real routes in src/app through the Me tab's stack (Me → User Settings).
// The root layout is swapped for a bare one because the real one waits on font loading.
let router: RenderRouterResult;

// No network: the Me screen's data call and the Post upload are mocked; the rest of api.ts is real.
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  getPostedSpots: jest.fn(),
  getHistory: jest.fn(async () => []),
  submitSpot: jest.fn(async () => {}),
}));
const mockGetPostedSpots = getPostedSpots as jest.MockedFunction<typeof getPostedSpots>;

// The Post tab's camera: permission granted, ready at once, and every shot is the same file.
jest.mock('expo-camera', () => {
  const React = require('react');
  const { View } = require('react-native');
  const CameraView = React.forwardRef(function CameraView(props: { onCameraReady?: () => void }, ref: unknown) {
    React.useImperativeHandle(ref, () => ({ takePictureAsync: async () => ({ uri: 'file:///new-spot.jpg' }) }));
    React.useEffect(() => props.onCameraReady?.(), []);
    return React.createElement(View, { testID: 'camera' });
  });
  return { CameraView, useCameraPermissions: () => [{ granted: true, canAskAgain: true }, jest.fn()] };
});
// Same as jest.setup.js, plus the Accuracy enum the Post screen reads.
jest.mock('expo-location', () => ({
  Accuracy: { High: 4, Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  getCurrentPositionAsync: jest.fn(async () => ({ coords: { latitude: 47.6553, longitude: -122.3035 } })),
  // Discover's location banner.
  reverseGeocodeAsync: jest.fn(async () => [{ district: 'University District', city: 'Seattle' }]),
  watchPositionAsync: jest.fn(async () => ({ remove: jest.fn() })),
}));

const MY_SPOTS: Hunt[] = [
  { id: 7, name: 'Gas Works', photoUri: 'https://bucket/gas.jpg', hearts: 90, submitter: 'tester' },
  { id: 9, name: 'Fremont Rocket', photoUri: 'https://bucket/rocket.jpg', hearts: 4, submitter: 'tester' },
];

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
  expect(await screen.findByText('2 spots posted · 94 hearts')).toBeOnTheScreen();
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
    jest.clearAllMocks();
    setSession(signedIn);
    mockGetPostedSpots.mockResolvedValue(MY_SPOTS);
    globalThis.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({}) }) as Response);
  });
  afterEach(() => clearSession());

  it('shows the username, stats and the Your Spots stamp book', async () => {
    await openMe();

    expect(screen.getByRole('heading', { name: 'tester' })).toBeOnTheScreen();
    expectStamps(MY_SPOTS);
    expect(screen.getByRole('button', { name: 'Post a spot' })).toBeOnTheScreen();
    // 2 stamps + Post a spot, then one empty row.
    expect(screen.getAllByTestId('stamp-slot-empty')).toHaveLength(3);
    expectMeTabSelected();
  });

  it('switches between Your Spots and Your Finds', async () => {
    await openMe();

    await fireEvent.press(screen.getByRole('button', { name: 'Your Finds' }));
    for (const spot of MY_SPOTS) {
      expect(screen.queryByTestId(`stamp-${spot.id}`)).not.toBeOnTheScreen();
    }
    expect(screen.getByText('No finds yet')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Post a spot' })).not.toBeOnTheScreen();
    // No finds: two empty rows.
    expect(screen.getAllByTestId('stamp-slot-empty')).toHaveLength(6);

    await fireEvent.press(screen.getByRole('button', { name: 'Your Spots' }));
    expectStamps(MY_SPOTS);
    expect(screen.getByRole('button', { name: 'Post a spot' })).toBeOnTheScreen();
  });

  it('Find a hunt on an empty Your Finds opens Discover', async () => {
    await openMe();

    await fireEvent.press(screen.getByRole('button', { name: 'Your Finds' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Find a hunt' }));

    await waitFor(() => expect(screen.getByRole('tab', { name: 'Discover' }).props.accessibilityState).toEqual({ selected: true }));
  });

  it('Post a spot opens the Post tab', async () => {
    await openMe();

    await fireEvent.press(screen.getByRole('button', { name: 'Post a spot' }));
    await waitFor(() => expect(router.getPathname()).toBe('/post'));
  });

  it('reloads every time the Me tab comes back into focus', async () => {
    await openMe();
    expect(mockGetPostedSpots).toHaveBeenCalledTimes(1);

    // Someone hearts a spot while the player is on another tab.
    mockGetPostedSpots.mockResolvedValue([{ ...MY_SPOTS[0], hearts: 91 }, MY_SPOTS[1]]);
    await fireEvent.press(screen.getByRole('tab', { name: 'Ranks' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Me' }));

    expect(await screen.findByText('2 spots posted · 95 hearts')).toBeOnTheScreen();
    expect(mockGetPostedSpots).toHaveBeenCalledTimes(2);
  });

  it('after a successful post, opening the Me tab shows the new spot', async () => {
    // Me has already been visited, so it is mounted with the old list.
    await openMe();

    // The server includes the new spot from now on, with 0 hearts and the title the player typed.
    const newSpot: Hunt = { id: 12, name: 'Hidden bench', photoUri: './photos/tester_1_spot.jpg', hearts: 0, submitter: 'tester' };
    mockGetPostedSpots.mockResolvedValue([...MY_SPOTS, newSpot]);

    await fireEvent.press(screen.getByRole('tab', { name: 'Post' }));
    const capture = await screen.findByRole('button', { name: 'Capture spot photo' });
    await waitFor(() => expect(capture).toBeEnabled());
    await fireEvent.press(capture);
    await fireEvent.changeText(screen.getByLabelText('Name this spot'), 'Hidden bench');
    const post = screen.getByRole('button', { name: 'Post spot' });
    await waitFor(() => expect(post).toBeEnabled());
    await fireEvent.press(post);
    expect(await screen.findByText('Your spot was posted.')).toBeOnTheScreen();
    expect(submitSpot).toHaveBeenCalledWith(signedIn, 'file:///new-spot.jpg', 'Hidden bench');

    await fireEvent.press(screen.getByRole('tab', { name: 'Me' }));
    expect(await screen.findByText('3 spots posted · 94 hearts')).toBeOnTheScreen();
    expect(screen.getByTestId('stamp-12')).toBeOnTheScreen();
    expect(screen.getByText('Hidden bench')).toBeOnTheScreen();
  });

  it('the gear opens User Settings inside the Me tab, and Back returns to Me', async () => {
    await openSettings();

    expect(router.getPathname()).toBe('/me/settings');
    expectMeTabSelected();

    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(router.getPathname()).toBe('/me'));
    expectMeTabSelected();
  });

  it('change username, change password and report feedback are disabled and marked coming soon', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await openSettings();

    expect(screen.getByText(/coming soon/i)).toBeOnTheScreen();
    for (const label of ['change username', 'change password', 'report feedback']) {
      const button = screen.getByRole('button', { name: label });
      expect(button).toBeDisabled();
      await fireEvent.press(button);
    }
    expect(alert).not.toHaveBeenCalled();
    expect(router.getPathname()).toBe('/me/settings');
    alert.mockRestore();
  });

  it('opens the How to play guide from User Settings', async () => {
    await openSettings();

    await fireEvent.press(screen.getByRole('button', { name: 'how to play' }));

    expect(router.getPathname()).toBe('/me/how-to-play');
    expect(await screen.findByText('How to play')).toBeOnTheScreen();
    expect(screen.getByText('Heartland is a neighborhood discovery game for all ages, encouraging newcomers and longtime residents alike to go out, explore, and connect with interesting locations around them.')).toBeOnTheScreen();
    expectMeTabSelected();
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
