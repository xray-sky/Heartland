import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { Button } from '@/components/Button';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { SegmentedToggle, type SegmentedOption } from '@/components/SegmentedToggle';
import { StampBook, type StampBookEmpty } from '@/components/StampBook';
import { gearInner, gearOuter } from '@/constants/figmaSvgs';
import { colors, fontSizes, profile as layout, radii, spacing, stampBook } from '@/constants/theme';
import { redirectToLogin } from '@/lib/authRedirect';
import { useProfile, type Profile } from '@/lib/useProfile';

type ProfileView = 'spots' | 'finds';

const VIEWS: readonly SegmentedOption<ProfileView>[] = [
  { value: 'spots', label: 'Your Spots' },
  { value: 'finds', label: 'Your Finds' },
];

const NO_SPOTS: StampBookEmpty = {
  title: 'No spots yet',
  hint: 'Post a spot and it becomes your first stamp.',
};

const NO_FINDS: StampBookEmpty = {
  title: 'No finds yet',
  hint: 'Start a hunt from Discover. Every spot you find lands here.',
};

function statsLine({ posted, totalHearts }: Profile): string {
  const spots = posted.length === 1 ? 'spot' : 'spots';
  const hearts = totalHearts === 1 ? 'heart' : 'hearts';
  return `${posted.length} ${spots} posted · ${totalHearts} ${hearts}`;
}

// Settings gear (Figma: two vectors, the centre circle centred in the outer ring).
function SettingsGear() {
  return (
    <PressableScale
      role="button"
      accessibilityLabel="User settings"
      hitSlop={spacing.sm}
      onPress={() => router.push('/me/settings')}
      style={styles.gear}>
      <SvgXml xml={gearOuter} width={37.3855} height={34.9865} />
      <View pointerEvents="none" style={styles.gearCentre}>
        <SvgXml xml={gearInner} width={13.2} height={12.45} />
      </View>
    </PressableScale>
  );
}

export default function MeScreen() {
  const { state, username, retry } = useProfile();
  const [view, setView] = useState<ProfileView>('spots');
  const profile = state.status === 'ready' ? state.profile : null;
  const unauthorized = state.status === 'error' && state.unauthorized;

  // Expired or missing session: drop it and go back to Login.
  useEffect(() => {
    if (unauthorized) {
      redirectToLogin();
    }
  }, [unauthorized]);

  const subtitle =
    profile != null ? statsLine(profile) : state.status === 'loading' ? 'Loading your stamp book...' : undefined;

  return (
    <Screen background="creamDeep">
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.title}>
            <ScreenTitle title={profile?.username ?? username} subtitle={subtitle} accent />
          </View>
          <SettingsGear />
        </View>

        <SegmentedToggle options={VIEWS} value={view} onChange={setView} style={styles.toggle} />

        {state.status === 'loading' && (
          <ActivityIndicator accessibilityLabel="Loading" color={colors.maroon} style={styles.status} />
        )}

        {state.status === 'error' && !state.unauthorized && (
          <View role="alert" style={styles.error}>
            <Text style={styles.errorText}>{state.message}</Text>
            <Button label="Try again" variant="secondary" onPress={retry} />
          </View>
        )}

        {profile != null &&
          (view === 'spots' ? (
            <StampBook
              key="spots"
              spots={profile.posted}
              onPostSpot={() => router.navigate('/post')}
              empty={NO_SPOTS}
              style={styles.book}
            />
          ) : (
            <StampBook
              key="finds"
              spots={profile.found}
              empty={{ ...NO_FINDS, action: { label: 'Find a hunt', onPress: () => router.navigate('/(tabs)') } }}
              style={styles.book}
            />
          ))}

        <Text style={styles.caption}>Each spot you post and find becomes a stamp in your book.</Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  title: {
    flex: 1,
  },
  gear: {
    marginTop: layout.gearTop,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gearCentre: {
    position: 'absolute',
  },
  toggle: {
    marginTop: layout.sectionGap,
  },
  book: {
    marginTop: layout.sectionGap,
  },
  status: {
    marginTop: spacing.xl,
  },
  // Same card as the stamp book, holding the message and a retry button.
  error: {
    marginTop: layout.sectionGap,
    alignItems: 'center',
    gap: spacing.md,
    padding: stampBook.padding,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.cream,
  },
  errorText: {
    fontSize: fontSizes.body,
    color: colors.maroonDark,
    textAlign: 'center',
  },
  // Pinned to the bottom of the screen, as in Figma, so it stays put between views.
  caption: {
    marginTop: 'auto',
    paddingTop: stampBook.captionGap,
    fontSize: fontSizes.meta,
    color: colors.muted,
    textAlign: 'center',
  },
});
