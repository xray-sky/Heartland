import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { HuntsNearbyCard } from '@/components/HuntsNearbyCard';
import { MapPlaceholder } from '@/components/MapPlaceholder';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { colors, fontSizes, fonts, spacing } from '@/constants/theme';
import { MOCK_SEARCH_RADIUS_MILES, getVisibleHunts, mockNearbyResponse } from '@/data/mockHunts';

export default function DiscoverScreen() {
  const hunts = getVisibleHunts(mockNearbyResponse);

  return (
    <Screen>
      <ScreenTitle title="Heartland" />
      <MapPlaceholder radiusLabel={`${MOCK_SEARCH_RADIUS_MILES} mi`} style={styles.map} />
      <Text role="heading" style={styles.sectionHeading}>
        Hunts nearby
      </Text>
      <HuntsNearbyCard hunts={hunts} onOpen={() => router.push('/hunts')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  map: {
    marginTop: spacing.md,
  },
  sectionHeading: {
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
    fontFamily: fonts.heading,
    fontSize: fontSizes.section,
    color: colors.maroonDark,
  },
});
