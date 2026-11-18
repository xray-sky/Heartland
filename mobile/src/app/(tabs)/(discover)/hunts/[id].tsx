import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { ActiveHuntMap } from '@/components/ActiveHuntMap';
import { Button } from '@/components/Button';
import { HuntNotFound } from '@/components/HuntNotFound';
import { HuntThumb } from '@/components/HuntThumb';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { activeHunt, colors, fontSizes, nearbyHunts, spacing } from '@/constants/theme';
import { findHunt } from '@/data/mockHunts';
import { clearActiveHunt } from '@/lib/activeHunt';
import { ApiError, GameRuleError, NotFoundError, abandonHunt, verifyHunt } from '@/lib/api';
import { handleUnauthorized, redirectToLogin } from '@/lib/authRedirect';
import { getSession } from '@/lib/session';

const KEEP_LOOKING = "Keep looking, you're not close enough yet";

function backToDiscover() {
  router.dismissTo('/');
}

async function abandon() {
  const session = getSession();
  if (session == null) {
    redirectToLogin();
    return;
  }
  try {
    await abandonHunt(session);
  } catch (caught) {
    if (handleUnauthorized(caught)) {
      return;
    }
    // 418 = the server has no hunt in progress, so there's nothing left to abandon.
    if (!(caught instanceof GameRuleError)) {
      Alert.alert("Couldn't abandon this hunt", caught instanceof ApiError ? caught.message : undefined);
      return;
    }
  }
  clearActiveHunt();
  backToDiscover();
}

function confirmAbandon() {
  Alert.alert('Abandon this hunt?', undefined, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Abandon', style: 'destructive', onPress: () => void abandon() },
  ]);
}

export default function ActiveHuntScreen() {
  // startLatitude/startLongitude: where the player started (see lib/startHunt.ts). Missing
  // after an app restart, and ActiveHuntMap says so instead of drawing the circle.
  const { id, startLatitude, startLongitude } = useLocalSearchParams<{
    id: string;
    startLatitude?: string;
    startLongitude?: string;
  }>();
  const hunt = findHunt(id);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  // Blocks a second /verify from a double tap before `checking` disables the button.
  const verifying = useRef(false);

  if (hunt == null) {
    return (
      <Screen>
        <ScreenTitle title="Active Hunt" />
        <HuntNotFound onBack={backToDiscover} />
      </Screen>
    );
  }

  const startingLocation =
    startLatitude != null &&
    startLongitude != null &&
    Number.isFinite(Number(startLatitude)) &&
    Number.isFinite(Number(startLongitude))
      ? { latitude: Number(startLatitude), longitude: Number(startLongitude) }
      : null;

  // "Found it!": sends a high-accuracy GPS fix to /verify. 200 → Found It with the time taken.
  const checkFound = async () => {
    if (verifying.current) {
      return;
    }
    const session = getSession();
    if (session == null) {
      redirectToLogin();
      return;
    }
    verifying.current = true;
    setChecking(true);
    setMessage(null);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setMessage('Location access is needed to check that you found it.');
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
      const result = await verifyHunt(session, position.coords.latitude, position.coords.longitude);
      clearActiveHunt();
      // Replace, so Back from Found It doesn't return to a hunt that's over.
      router.replace(`/hunts/${hunt.id}/found?elapsed=${result.elapsedSeconds}`);
    } catch (caught) {
      if (handleUnauthorized(caught)) {
        return;
      }
      if (caught instanceof NotFoundError) {
        setMessage(KEEP_LOOKING);
      } else if (caught instanceof GameRuleError) {
        setMessage("You're not on this hunt any more. Start it again from Nearby Hunts.");
      } else if (caught instanceof ApiError) {
        setMessage(caught.message);
      } else {
        setMessage("Couldn't get your location. Please try again.");
      }
    } finally {
      verifying.current = false;
      setChecking(false);
    }
  };

  return (
    <Screen>
      <ScreenTitle title="Active Hunt" />
      <ActiveHuntMap startingLocation={startingLocation} style={styles.map}>
        <HuntThumb hunt={hunt} style={styles.thumb} />
        <View style={styles.actions}>
          <Button
            label="Abandon Hunt"
            variant="secondary"
            size="large"
            disabled={checking}
            onPress={confirmAbandon}
            style={styles.action}
          />
          <Button
            label={checking ? 'Checking...' : 'Found it!'}
            size="large"
            disabled={checking}
            onPress={() => void checkFound()}
            style={styles.action}
          />
        </View>
      </ActiveHuntMap>
      {message != null && (
        <Text style={styles.message} role="alert">
          {message}
        </Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  map: {
    marginTop: spacing.md,
  },
  thumb: {
    position: 'absolute',
    ...activeHunt.cardInset,
  },
  actions: {
    position: 'absolute',
    left: activeHunt.actionsInset.side,
    right: activeHunt.actionsInset.side,
    bottom: activeHunt.actionsInset.bottom,
    flexDirection: 'row',
    gap: nearbyHunts.actionsGap,
  },
  action: {
    flex: 1,
  },
  message: {
    marginTop: spacing.md,
    fontSize: fontSizes.body,
    color: colors.maroonDark,
    textAlign: 'center',
  },
});
