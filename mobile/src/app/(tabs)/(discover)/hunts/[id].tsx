import { router, useLocalSearchParams } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { HuntNotFound } from '@/components/HuntNotFound';
import { HuntThumb } from '@/components/HuntThumb';
import { MapPlaceholder } from '@/components/MapPlaceholder';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { activeHunt, nearbyHunts, spacing } from '@/constants/theme';
import { findHunt } from '@/data/mockHunts';
import { ApiError, abandonHunt } from '@/lib/api';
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
  const { id } = useLocalSearchParams<{ id: string }>();
  const hunt = findHunt(id);

  if (hunt == null) {
    return (
      <Screen>
        <ScreenTitle title="Active Hunt" />
        <HuntNotFound onBack={backToDiscover} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenTitle title="Active Hunt" />
      <MapPlaceholder view="hunt" style={styles.map}>
        <HuntThumb hunt={hunt} style={styles.thumb} />
        <View style={styles.actions}>
          <Button label="Abandon Hunt" variant="secondary" size="large" onPress={confirmAbandon} style={styles.action} />
          <Button
            label="Found it!"
            size="large"
            onPress={() => router.push(`/hunts/${hunt.id}/found`)}
            style={styles.action}
          />
        </View>
      </MapPlaceholder>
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
