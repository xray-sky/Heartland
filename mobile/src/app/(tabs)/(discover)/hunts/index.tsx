import { router } from 'expo-router';
import * as Location from 'expo-location';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/Button';
import { PostcardStack } from '@/components/PostcardStack';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { StackCounter } from '@/components/StackCounter';
import { colors, fontSizes, nearbyHunts, spacing } from '@/constants/theme';
import { getVisibleHunts, type Hunt } from '@/data/mockHunts';
import { shuffle } from '@/lib/shuffle';
import { useNearbyHunts } from '@/lib/useNearbyHunts';
import { ApiError, beginHunt } from '@/lib/api';
import { getSession } from '@/lib/session';

// Puts hunts in the order of `order` (hunt ids). Hunts not in it keep their place at the end.
function inOrder(hunts: Hunt[], order: number[]): Hunt[] {
  const rank = (hunt: Hunt) => {
    const index = order.indexOf(hunt.id);
    return index === -1 ? order.length : index;
  };
  return [...hunts].sort((a, b) => rank(a) - rank(b));
}

export default function NearbyHuntsScreen() {
  const { response, loading, error } = useNearbyHunts();
  const [order, setOrder] = useState<number[]>([]);
  const hunts = inOrder(response == null ? [] : getVisibleHunts(response), order);
  const [topIndex, setTopIndex] = useState(0);
  const top = hunts[topIndex];

  // Swiped cards go to the back, so the stack loops.
  const next = () => setTopIndex((index) => (index + 1) % hunts.length);

  // Shuffles the cards still to come, starting from the top one, and shows the new top card.
  const shuffleRemaining = () => {
    const remaining = [...hunts.slice(topIndex), ...hunts.slice(0, topIndex)];
    setOrder(shuffle(remaining).map((hunt) => hunt.id));
    setTopIndex(0);
  };

  const startHunt = async () => {
    if (top == null) return;

    const session = getSession();
    if (session == null) {
      Alert.alert('Unable to start hunt', 'Sign in again to start this hunt.');
      return;
    }

    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Location access required', 'Allow location access to start this hunt.');
        return;
      }

      const position = await Location.getCurrentPositionAsync({});
      await beginHunt(session, top.id);
      router.push(
        `/hunts/${top.id}?startLatitude=${position.coords.latitude}&startLongitude=${position.coords.longitude}`,
      );
    } catch (caught) {
      if (caught instanceof ApiError) {
        Alert.alert('Unable to start hunt', caught.message);
      } else {
        Alert.alert('Unable to get location', 'Could not determine your location. The hunt was not started.');
      }
    }
  };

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
          <PostcardStack hunts={hunts} topIndex={topIndex} onNext={next} style={styles.stack} />
          <Text style={styles.hint}>Swipe to see next</Text>
          <StackCounter position={topIndex + 1} total={hunts.length} />
          <View style={styles.actions}>
            <Button
              label="Shuffle"
              variant="secondary"
              size="large"
              onPress={shuffleRemaining}
              style={styles.shuffle}
            />
            <Button
              label="Start the hunt"
              size="large"
              onPress={() => void startHunt()}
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
  hint: {
    textAlign: 'center',
    marginBottom: spacing.sm,
    fontSize: fontSizes.small,
    color: colors.muted,
  },
  actions: {
    flexDirection: 'row',
    gap: nearbyHunts.actionsGap,
    marginTop: spacing.lg,
  },
  shuffle: {
    width: nearbyHunts.shuffleWidth,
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
