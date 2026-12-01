import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { colors, fontSizes, spacing, userSettings } from '@/constants/theme';
import { logout } from '@/lib/api';
import { clearSession, getSession } from '@/lib/session';

// Not built yet: shown disabled (muted, no press animation or haptic) so players can see what's coming.
const noop = () => {};

// Clears the session and returns to Login straight away. The server-side logout
// (POST /logout) is best effort: if it fails, the session still expires on its own.
function logOut() {
  const session = getSession();
  clearSession();
  if (session != null) {
    logout(session).catch(() => {});
  }
  router.replace('/login');
}

export default function UserSettingsScreen() {
  return (
    <Screen background="creamDeep">
      <View style={styles.header}>
        <BackButton variant="chevron" style={styles.back} />
        <View style={styles.title}>
          <ScreenTitle title="User Settings" accent centered />
        </View>
        <View style={styles.spacer} />
      </View>

      <View style={styles.list}>
        <Button label="how to play" variant="cream" size="xl" onPress={() => router.push('/me/how-to-play')} />
        <Button label="log out" variant="cream" size="xl" onPress={logOut} />
        <Button label="change username" variant="cream" size="xl" disabled onPress={noop} />
        <Button label="change password" variant="cream" size="xl" disabled onPress={noop} />
        <Button label="report feedback" variant="cream" size="xl" disabled onPress={noop} />
        <Text style={styles.comingSoon}>Changing your username or password and sending feedback are coming soon.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // Same top offset as ScreenTitle's padding, so the arrow centres on the title line.
  back: {
    marginLeft: userSettings.backInset,
    marginTop: spacing.md,
  },
  title: {
    flex: 1,
  },
  // Balances the back button so the title is centred on the screen.
  spacer: {
    width: userSettings.backSize + userSettings.backInset,
  },
  list: {
    marginTop: userSettings.listTop,
    gap: userSettings.gap,
  },
  comingSoon: {
    color: colors.muted,
    fontSize: fontSizes.body,
    textAlign: 'center',
  },
});
