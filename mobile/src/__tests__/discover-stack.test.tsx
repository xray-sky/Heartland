import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen, waitFor, type RenderRouterResult } from 'expo-router/testing-library';

// Drives the real routes in src/app through the Discover tab's nested stack.
// The root layout is swapped for a bare Stack because it waits on font loading.
let router: RenderRouterResult;

async function openNearbyHunts() {
  router = await renderRouter(
    { appDir: 'src/app', overrides: { _layout: () => <Stack screenOptions={{ headerShown: false }} /> } },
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
});
