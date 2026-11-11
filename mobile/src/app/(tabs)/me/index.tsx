import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { SegmentedToggle, type SegmentedOption } from '@/components/SegmentedToggle';
import { StampBook } from '@/components/StampBook';
import { gearInner, gearOuter } from '@/constants/figmaSvgs';
import { colors, fontSizes, profile as layout, spacing, stampBook } from '@/constants/theme';
import { useProfile, type Profile } from '@/lib/useProfile';

type ProfileView = 'spots' | 'finds';

const VIEWS: readonly SegmentedOption<ProfileView>[] = [
  { value: 'spots', label: 'Your Spots' },
  { value: 'finds', label: 'Your Finds' },
];

function statsLine({ posted, totalHearts }: Profile): string {
  const spots = posted.length === 1 ? 'spot' : 'spots';
  const hearts = totalHearts === 1 ? 'heart' : 'hearts';
  return `${posted.length} ${spots} posted · ${totalHearts} ${hearts}`;
}

// Settings gear (Figma: two vectors, the centre circle centred in the outer ring).
function SettingsGear() {
  return (
    <Pressable
      role="button"
      accessibilityLabel="User settings"
      hitSlop={spacing.sm}
      onPress={() => router.push('/me/settings')}
      style={styles.gear}>
      <SvgXml xml={gearOuter} width={37.3855} height={34.9865} />
      <View pointerEvents="none" style={styles.gearCentre}>
        <SvgXml xml={gearInner} width={13.2} height={12.45} />
      </View>
    </Pressable>
  );
}

export default function MeScreen() {
  const { profile, error } = useProfile();
  const [view, setView] = useState<ProfileView>('spots');

  return (
    <Screen background="white">
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.title}>
            <ScreenTitle
              title={profile?.username ?? ''}
              subtitle={profile != null ? statsLine(profile) : (error ?? 'Loading your stamp book...')}
              accent
            />
          </View>
          <SettingsGear />
        </View>

        <SegmentedToggle options={VIEWS} value={view} onChange={setView} style={styles.toggle} />

        {profile != null &&
          (view === 'spots' ? (
            <StampBook
              key="spots"
              spots={profile.posted}
              onPostSpot={() => router.navigate('/post')}
              style={styles.book}
            />
          ) : (
            <StampBook key="finds" spots={profile.found} style={styles.book} />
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
  // Pinned to the bottom of the screen, as in Figma, so it stays put between views.
  caption: {
    marginTop: 'auto',
    paddingTop: stampBook.captionGap,
    fontSize: fontSizes.meta,
    color: colors.muted,
    textAlign: 'center',
  },
});
