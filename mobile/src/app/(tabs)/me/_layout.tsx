import { Stack } from 'expo-router';

// Me tab's own stack: Me → User Settings.
// The floating tab bar stays visible and keeps Me highlighted on both screens.
// Pressing the Me tab from User Settings pops back to Me (built into Stack).

// Opening User Settings directly still puts Me underneath it.
export const unstable_settings = {
  anchor: 'index',
};

export default function MeLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
