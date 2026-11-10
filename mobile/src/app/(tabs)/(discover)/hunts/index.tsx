import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/Button';
import { PostcardStack } from '@/components/PostcardStack';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { StackCounter } from '@/components/StackCounter';
import { colors, fontSizes, nearbyHunts, spacing } from '@/constants/theme';
import { getVisibleHunts } from '@/data/mockHunts';
import { useNearbyHunts } from '@/lib/useNearbyHunts';

export default function NearbyHuntsScreen() {
  const { response, loading, error } = useNearbyHunts();
  const hunts = response == null ? [] : getVisibleHunts(response);
  const [topIndex, setTopIndex] = useState(0);
  const top = hunts[topIndex];

  // Skipped cards go to the back, so the stack loops.
  const skip = () => setTopIndex((index) => (index + 1) % hunts.length);

  return (
    <Screen>
      <BackButton />
      <ScreenTitle title="Nearby Hunts" />
      {loading ? (
        <Text style={styles.empty}>Finding hunts near you...</Text>
      ) : error != null ? (
        <Text style={styles.empty}>{error}</Text>
      ) : top == null ? (
        <Text style={styles.empty}>No hunts nearby right now.</Text>
      ) : (
        <>
          <PostcardStack hunts={hunts} topIndex={topIndex} onSkip={skip} style={styles.stack} />
          <StackCounter position={topIndex + 1} total={hunts.length} />
          <View style={styles.actions}>
            <Button label="Skip" variant="secondary" size="large" onPress={skip} style={styles.skip} />
            <Button
              label="Start the hunt"
              size="large"
              onPress={() => router.push(`/hunts/${top.id}`)}
              style={styles.start}
            />
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    marginTop: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    gap: nearbyHunts.actionsGap,
    marginTop: spacing.lg,
  },
  skip: {
    width: nearbyHunts.skipWidth,
  },
  start: {
    flex: 1,
  },
  empty: {
    marginTop: spacing.md,
    fontSize: fontSizes.body,
    color: colors.muted,
  },
});
