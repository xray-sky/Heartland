import * as Location from 'expo-location';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { Button } from '@/components/Button';
import { PostcardStack } from '@/components/PostcardStack';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { locationPin } from '@/constants/figmaSvgs';
import { colors, fontSizes, fonts, nearbyHunts, radii, spacing } from '@/constants/theme';
import { getVisibleHunts } from '@/data/mockHunts';
import type { Coords } from '@/lib/activeHunt';
import { redirectToLogin } from '@/lib/authRedirect';
import { SWIPE_HINT, useHuntDeck } from '@/lib/huntDeck';
import { getSession } from '@/lib/session';
import { startHunt } from '@/lib/startHunt';
import { useNearbyHunts } from '@/lib/useNearbyHunts';

export default function DiscoverScreen() {
  const { response, loading, error } = useNearbyHunts();
  const deck = useHuntDeck(response == null ? [] : getVisibleHunts(response));
  const { hunts, topIndex, top } = deck;
  const [starting, setStarting] = useState(false);

  const start = async () => {
    if (top == null) return;
    const session = getSession();
    if (session == null) {
      redirectToLogin();
      return;
    }
    setStarting(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Location access required', 'Allow location access to start this hunt.');
        return;
      }
      const position = await Location.getCurrentPositionAsync({});
      const location: Coords = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      await startHunt(session, top, location);
    } catch {
      Alert.alert('Unable to get location', 'Could not determine your location. The hunt was not started.');
    } finally {
      setStarting(false);
    }
  };

  return (
    <Screen>
      <ScreenTitle title="Discover" />
      <View style={styles.locationPill}>
        <View style={styles.locationPin}>
          <SvgXml xml={locationPin} width={24} height={30} />
        </View>
        <View style={styles.locationName}>
          <Text style={styles.locationText}>University District, Seattle</Text>
        </View>
      </View>
      {loading ? (
        <Text style={styles.status}>Finding hunts near you...</Text>
      ) : error != null ? (
        <Text style={styles.status}>{error}</Text>
      ) : top == null ? (
        <Text style={styles.status}>No hunts nearby right now.</Text>
      ) : (
        <>
          <PostcardStack
            hunts={hunts}
            topIndex={topIndex}
            onNext={deck.next}
            onPrevious={deck.previous}
            canGoBack={deck.canGoBack}
            returning={deck.returning}
            shuffles={deck.shuffles}
            style={styles.stack}
          />
          <View style={styles.counter}>
            <Text style={styles.counterPosition}>
              {topIndex + 1} of {hunts.length}
            </Text>
            <View style={styles.counterDot} />
            <Text style={styles.counterHint}>{SWIPE_HINT}</Text>
          </View>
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
              onPress={() => void start()}
              style={styles.start}
            />
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  locationPill: {
    height: 46,
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.maroon,
    backgroundColor: colors.cream,
    overflow: 'hidden',
  },
  locationPin: {
    width: 46,
    height: 46,
    marginLeft: -1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 23,
    backgroundColor: colors.maroon,
  },
  locationName: {
    flex: 1,
    alignItems: 'center',
  },
  locationText: {
    fontFamily: fonts.heading,
    fontSize: 17,
    color: colors.maroonDark,
  },
  stack: {
    marginTop: spacing.xl,
  },
  counter: {
    marginTop: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterPosition: {
    fontSize: fontSizes.small,
    fontWeight: '600',
    color: colors.maroon,
  },
  counterDot: {
    width: 4,
    height: 4,
    marginHorizontal: spacing.sm,
    borderRadius: 2,
    backgroundColor: colors.line,
  },
  // Wraps rather than overflowing on narrow phones.
  counterHint: {
    flexShrink: 1,
    fontSize: fontSizes.small,
    color: colors.muted,
  },
  status: {
    marginTop: spacing.sm,
    fontSize: fontSizes.body,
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
});
