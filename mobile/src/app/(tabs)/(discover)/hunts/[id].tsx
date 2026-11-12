import { router, useLocalSearchParams } from 'expo-router';
import * as Location from 'expo-location';
import { useRef } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { ActiveHuntMap } from '@/components/ActiveHuntMap';
import { HuntNotFound } from '@/components/HuntNotFound';
import { HuntThumb } from '@/components/HuntThumb';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { activeHunt, nearbyHunts, spacing } from '@/constants/theme';
import { findHunt } from '@/data/mockHunts';
import { ApiError, abandonHunt, verifyHunt } from '@/lib/api';
import { getSession } from '@/lib/session';

function backToDiscover() {
  router.dismissTo('/');
}

function confirmAbandon() {
  Alert.alert('Abandon this hunt?', undefined, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Abandon',
      style: 'destructive',
      onPress: () => {
        void abandonActiveHunt();
      },
    },
  ]);
}

async function abandonActiveHunt() {
  const session = getSession();
  if (session == null) {
    Alert.alert('Unable to abandon hunt', 'Sign in again to abandon this hunt.');
    return;
  }

  try {
    await abandonHunt(session);
    backToDiscover();
  } catch (caught) {
    Alert.alert(
      'Unable to abandon hunt',
      caught instanceof ApiError ? caught.message : 'Could not abandon the hunt.',
    );
  }
}

export default function ActiveHuntScreen() {
  const { id, startLatitude, startLongitude } = useLocalSearchParams<{
    id: string;
    startLatitude?: string;
    startLongitude?: string;
  }>();
  const hunt = findHunt(id);
  const verificationInProgress = useRef(false);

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

  const checkLocation = async () => {
    if (verificationInProgress.current) return;
    verificationInProgress.current = true;

    try {
      const session = getSession();
      if (session == null) {
        Alert.alert('Unable to verify location', 'Sign in again to complete this hunt.');
        return;
      }

      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Location access required', 'Allow location access to verify that you found this spot.');
        return;
      }

      const position = await Location.getCurrentPositionAsync({});
      await verifyHunt(session, position.coords.latitude, position.coords.longitude);
      router.push(`/hunts/${hunt.id}/found`);
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 404) {
        Alert.alert('Not there yet', caught.message);
      } else {
        Alert.alert(
          'Unable to verify location',
          caught instanceof ApiError ? caught.message : 'Could not verify this location. Please try again.',
        );
      }
    } finally {
      verificationInProgress.current = false;
    }
  };

  return (
    <Screen>
      <ScreenTitle title="Active Hunt" />
      <ActiveHuntMap startingLocation={startingLocation} style={styles.map}>
        <HuntThumb hunt={hunt} style={styles.thumb} />
        <View style={styles.actions}>
          <Button label="Abandon Hunt" variant="secondary" size="large" onPress={confirmAbandon} style={styles.action} />
          <Button
            label="Found it!"
            size="large"
            onPress={() => void checkLocation()}
            style={styles.action}
          />
        </View>
      </ActiveHuntMap>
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
});
