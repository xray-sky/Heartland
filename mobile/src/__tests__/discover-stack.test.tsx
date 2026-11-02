import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen, waitFor, type RenderRouterResult } from 'expo-router/testing-library';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

// Drives the real routes in src/app through the Discover tab's nested stack.
// The root layout is swapped for a bare one because the real one waits on font loading.
let router: RenderRouterResult;

function TestRootLayout() {
  return (
    <GestureHandlerRootView>
      <Stack screenOptions={{ headerShown: false }} />
    </GestureHandlerRootView>
  );
}

async function openNearbyHunts() {
  router = await renderRouter(
    { appDir: 'src/app', overrides: { _layout: TestRootLayout } },
    { initialUrl: '/' },
  );
  await fireEvent.press(await screen.findByRole('button', { name: 'Open hunts' }));
  expect(await screen.findByText('Nearby Hunts')).toBeOnTheScreen();
}

function expectDiscoverTabSelected() {
  expect(screen.getByRole('tab', { name: 'Discover' }).props.accessibilityState).toEqual({ selected: true });
}

describe('Discover stack', () => {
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

  it('Skip brings the next card forward and loops round', async () => {
    await openNearbyHunts();
    expect(screen.getByText('1 of 3')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));
    expect(screen.getByText('2 of 3')).toBeOnTheScreen();

    for (let i = 0; i < 2; i++) {
      await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));
    }
    expect(screen.getByText('1 of 3')).toBeOnTheScreen();
  });

  it('Start the hunt opens Active Hunt for the top card inside the Discover tab', async () => {
    await openNearbyHunts();
    await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Start the hunt' }));
    expect(await screen.findByText('Active Hunt')).toBeOnTheScreen();
    expect(router.getPathname()).toBe('/hunts/34');
    expectDiscoverTabSelected();
  });
});
