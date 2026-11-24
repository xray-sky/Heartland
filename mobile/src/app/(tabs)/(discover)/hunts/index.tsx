import * as Location from 'expo-location';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/Button';
import { DeckHint } from '@/components/DeckHint';
import { PostcardStack } from '@/components/PostcardStack';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { StackCounter } from '@/components/StackCounter';
import { colors, fontSizes, nearbyHunts, spacing } from '@/constants/theme';
import { getVisibleHunts, type Hunt } from '@/data/mockHunts';
import type { Coords } from '@/lib/activeHunt';
import { redirectToLogin } from '@/lib/authRedirect';
import { useHuntDeck } from '@/lib/huntDeck';
import { getSession } from '@/lib/session';
import { startHunt } from '@/lib/startHunt';
import { useNearbyHunts } from '@/lib/useNearbyHunts';

// Where the player is now, for Active Hunt's map. Shows a message and returns null if
// location access is denied or the fix fails; the hunt isn't started without it.
async function currentLocation(): Promise<Coords | null> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== 'granted') {
      Alert.alert('Location access required', 'Allow location access to start this hunt.');
      return null;
    }
    const position = await Location.getCurrentPositionAsync({});
    return { latitude: position.coords.latitude, longitude: position.coords.longitude };
  } catch {
    Alert.alert('Unable to get location', 'Could not determine your location. The hunt was not started.');
    return null;
  }
}

export default function NearbyHuntsScreen() {
  const { response, loading, error } = useNearbyHunts();
  const deck = useHuntDeck(response == null ? [] : getVisibleHunts(response));
  const { hunts, topIndex, top } = deck;
  const [starting, setStarting] = useState(false);

  const start = async (hunt: Hunt) => {
    const session = getSession();
    if (session == null) {
      redirectToLogin();
      return;
    }
    setStarting(true);
    try {
      const location = await currentLocation();
      if (location == null) {
        return;
      }
      await startHunt(session, hunt, location);
    } finally {
      setStarting(false);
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
          <PostcardStack
            hunts={hunts}
            topIndex={topIndex}
            onNext={deck.next}
            returnedFrom={deck.returnedFrom}
            onPressTop={starting ? undefined : () => void start(top)}
            shuffles={deck.shuffles}
            style={styles.stack}
          />
          <DeckHint canGoBack={deck.canGoBack} onPrevious={deck.previous} hintStyle={styles.hint} style={styles.previous} />
          <StackCounter position={topIndex + 1} total={hunts.length} />
          <View style={styles.actions}>
            <Button
              label="Shuffle"
              variant="secondary"
              size="large"
              haptic="impact"
              onPress={deck.shuffle}
              style={styles.shuffle}
            />
            <Button
              label={starting ? 'Starting...' : 'Start the hunt'}
              size="large"
              disabled={starting}
              onPress={() => void start(top)}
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
  },
  previous: {
    marginBottom: spacing.sm,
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
