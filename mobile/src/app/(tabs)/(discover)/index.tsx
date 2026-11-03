import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { DiscoverMap } from '@/components/DiscoverMap';
import { HuntsNearbyCard } from '@/components/HuntsNearbyCard';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { colors, fontSizes, fonts, spacing } from '@/constants/theme';
import { getVisibleHunts } from '@/data/mockHunts';
import { useNearbyHunts } from '@/lib/useNearbyHunts';

export default function DiscoverScreen() {
  const { response, loading, error } = useNearbyHunts();
  const hunts = response == null ? [] : getVisibleHunts(response);

  return (
    <Screen>
      <ScreenTitle title="Heartland" />
      <DiscoverMap style={styles.map} />
      <Text role="heading" style={styles.sectionHeading}>
        Hunts nearby
      </Text>
      {loading ? (
        <Text style={styles.status}>Finding hunts near you...</Text>
      ) : error != null ? (
        <Text style={styles.status}>{error}</Text>
      ) : (
        <HuntsNearbyCard hunts={hunts} onOpen={() => router.push('/hunts')} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  map: {
    marginTop: spacing.md,
  },
  status: {
    marginTop: spacing.sm,
    fontSize: fontSizes.body,
    color: colors.muted,
  },
  sectionHeading: {
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
    fontFamily: fonts.heading,
    fontSize: fontSizes.section,
    color: colors.maroonDark,
  },
});
