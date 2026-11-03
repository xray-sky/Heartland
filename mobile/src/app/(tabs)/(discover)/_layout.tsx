import { Stack } from 'expo-router';

// Discover tab's own stack: Discover → Nearby Hunts → (later) Active Hunt, Found It.
// The floating tab bar stays visible and keeps Discover highlighted on every screen here.
// Pressing the Discover tab while deeper in the stack pops back to Discover (built into Stack).

// Opening a deeper screen directly (e.g. a /hunts link) still puts Discover underneath it.
export const unstable_settings = {
  anchor: 'index',
};

export default function DiscoverLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
