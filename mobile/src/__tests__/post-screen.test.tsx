import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import PostScreen from '@/app/(tabs)/post';
import { API_BASE_URL } from '@/lib/api';
import { clearSession, setSession } from '@/lib/session';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), navigate: jest.fn(), back: jest.fn() },
}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

// Camera granted; CameraView is a plain View that reports ready and returns a fixed photo.
jest.mock('expo-camera', () => {
  const React = require('react');
  const { View } = require('react-native');
  const CameraView = React.forwardRef(function MockCameraView(
    { onCameraReady }: { onCameraReady?: () => void },
    ref: unknown,
  ) {
    React.useImperativeHandle(ref, () => ({
      takePictureAsync: jest.fn(async () => ({ uri: 'file:///spot.jpg' })),
    }));
    React.useEffect(() => {
      onCameraReady?.();
    }, [onCameraReady]);
    return React.createElement(View, { testID: 'camera-view' });
  });
  return {
    CameraView,
    useCameraPermissions: () => [{ granted: true, canAskAgain: true }, jest.fn()],
  };
});

// The shared mock in jest.setup.js has no Accuracy enum, which the Post screen reads.
jest.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  getCurrentPositionAsync: jest.fn(async () => ({ coords: { latitude: 47.6553, longitude: -122.3035 } })),
}));

// submitSpot wraps the photo in an expo-file-system File. Jest's FormData is Node's, which
// only accepts a Blob as a file part, so the mock is an empty Blob.
jest.mock('expo-file-system', () => ({
  File: class extends Blob {
    constructor() {
      super([]);
    }
  },
}));

function mockFetch() {
  const fetchMock = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({}) }) as Response);
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

// Parses the JSON from the `body` part of the multipart /submit request.
function submittedBody(fetchMock: jest.Mock): Record<string, unknown> {
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe(`${API_BASE_URL}/submit`);
  const form = init.body as FormData;
  expect(form.get('bitmap')).not.toBeNull();
  return JSON.parse(String(form.get('body'))) as Record<string, unknown>;
}

async function renderWithPhoto() {
  await render(<PostScreen />);
  await fireEvent.press(screen.getByLabelText('Capture spot photo'));
  await screen.findByTestId('spot-title-input');
}

function postButton() {
  return screen.getByLabelText('Post spot');
}

beforeEach(() => {
  setSession({ username: 'tester', sessionId: 'test-session', expires: '2099-01-01T00:00:00Z' });
});

afterEach(() => {
  clearSession();
});

describe('Post screen title', () => {
  it('hides the title field until a photo is captured', async () => {
    await render(<PostScreen />);

    expect(screen.queryByTestId('spot-title-input')).toBeNull();
  });

  it('keeps Post disabled with an empty or whitespace-only title', async () => {
    const fetchMock = mockFetch();
    await renderWithPhoto();

    expect(postButton()).toBeDisabled();

    await fireEvent.changeText(screen.getByTestId('spot-title-input'), '    ');
    expect(postButton()).toBeDisabled();
    expect(screen.getByTestId('spot-title-count')).toHaveTextContent('0/32');

    await fireEvent.press(postButton());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('trims the title and sends it as `name` in the /submit body', async () => {
    const fetchMock = mockFetch();
    await renderWithPhoto();

    await fireEvent.changeText(screen.getByTestId('spot-title-input'), 'Hidden bench by Drumheller  ');
    expect(postButton()).toBeEnabled();

    await fireEvent.press(postButton());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(submittedBody(fetchMock)).toEqual({ session_id: 'test-session', name: 'Hidden bench by Drumheller' });
    expect(await screen.findByText('Your spot was posted.')).toBeOnTheScreen();
  });

  it('caps the title at 32 code points and counts emoji the way Postgres does', async () => {
    await renderWithPhoto();
    const input = screen.getByTestId('spot-title-input');

    await fireEvent.changeText(input, 'a'.repeat(40));
    expect(input.props.value).toBe('a'.repeat(32));
    expect(screen.getByTestId('spot-title-count')).toHaveTextContent('32/32');

    // 👨‍👩‍👧 is 5 code points (3 emoji + 2 zero-width joiners), though it shows as one glyph.
    await fireEvent.changeText(input, '👨‍👩‍👧');
    expect(screen.getByTestId('spot-title-count')).toHaveTextContent('5/32');
  });
});
