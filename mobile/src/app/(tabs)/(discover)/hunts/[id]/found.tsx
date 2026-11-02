import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { HuntNotFound } from '@/components/HuntNotFound';
import { Postcard } from '@/components/Postcard';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { colors, fontSizes, nearbyHunts, spacing } from '@/constants/theme';
import { findHunt } from '@/data/mockHunts';

function backToDiscover() {
  router.dismissTo('/');
}

// Found It: reveals the postcard of the hunt that was started (same id as Active Hunt).
export default function FoundItScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const hunt = findHunt(id);
  // Local only until the backend has an endpoint for hearting a spot.
  const [hearted, setHearted] = useState(false);

  if (hunt == null) {
    return (
      <Screen>
        <ScreenTitle title="You found it!" accent />
        <HuntNotFound onBack={backToDiscover} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenTitle title="You found it!" accent />
      <Postcard hunt={hunt} label="Found!" style={styles.card} testID="found-postcard" />
      <Text style={styles.message}>Nice work. {hunt.submitter} will see that you found their spot.</Text>
      <View style={styles.actions}>
        <Button
          label={hearted ? '♥ Hearted' : '♡ Heart it'}
          variant="secondary"
          size="large"
          onPress={() => setHearted((h) => !h)}
          style={styles.action}
        />
        <Button label="Back to Discover" size="large" onPress={backToDiscover} style={styles.action} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Shrinks (photo first) on short screens so the buttons stay above the tab bar.
  card: {
    alignSelf: 'center',
    flexShrink: 1,
    marginTop: spacing.xl,
  },
  message: {
    marginTop: spacing.lg,
    fontSize: fontSizes.subtitle,
    color: colors.muted,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: nearbyHunts.actionsGap,
    marginTop: spacing.lg,
  },
  action: {
    flex: 1,
  },
});
