import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { HuntNotFound } from '@/components/HuntNotFound';
import { Postcard } from '@/components/Postcard';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { colors, fontSizes, nearbyHunts, spacing } from '@/constants/theme';
import { findHunt, type Hunt } from '@/data/mockHunts';
import { ApiError, heartSpot } from '@/lib/api';
import { handleUnauthorized, redirectToLogin } from '@/lib/authRedirect';
import { formatElapsed } from '@/lib/formatElapsed';
import { getSession } from '@/lib/session';

function backToDiscover() {
  router.dismissTo('/');
}

// "You found maya_r's spot in 2m 05s." The time is left out if the route has none.
function foundMessage(hunt: Hunt, elapsed: string | undefined): string {
  const whose = hunt.submitter.trim() === '' ? 'this spot' : `${hunt.submitter}'s spot`;
  const seconds = elapsed == null ? NaN : Number(elapsed);
  return Number.isFinite(seconds) ? `You found ${whose} in ${formatElapsed(seconds)}.` : `You found ${whose}.`;
}

type HeartState = 'idle' | 'sending' | 'hearted';

// Found It: reveals the postcard of the hunt that was started (same id as Active Hunt).
// `elapsed` (seconds) comes from /verify.
export default function FoundItScreen() {
  const { id, elapsed } = useLocalSearchParams<{ id: string; elapsed?: string }>();
  const hunt = findHunt(id);
  const [heart, setHeart] = useState<HeartState>('idle');
  const [heartError, setHeartError] = useState<string | null>(null);

  if (hunt == null) {
    return (
      <Screen>
        <ScreenTitle title="You found it!" accent />
        <HuntNotFound onBack={backToDiscover} />
      </Screen>
    );
  }

  // One heart per find: the button disables itself once /heart succeeds.
  const sendHeart = async () => {
    const session = getSession();
    if (session == null) {
      redirectToLogin();
      return;
    }
    setHeart('sending');
    setHeartError(null);
    try {
      await heartSpot(session, hunt.id);
      setHeart('hearted');
    } catch (caught) {
      if (handleUnauthorized(caught)) {
        return;
      }
      setHeart('idle');
      setHeartError(caught instanceof ApiError ? caught.message : "Couldn't heart this spot.");
    }
  };

  return (
    <Screen>
      <ScreenTitle title="You found it!" accent />
      <Postcard hunt={hunt} label="Found!" style={styles.card} testID="found-postcard" />
      <Text style={styles.message}>{foundMessage(hunt, elapsed)}</Text>
      {heartError != null && (
        <Text style={styles.error} role="alert">
          {heartError}
        </Text>
      )}
      <View style={styles.actions}>
        <Button
          label={heart === 'hearted' ? '♥ Hearted' : heart === 'sending' ? 'Hearting...' : '♡ Heart it'}
          variant="secondary"
          size="large"
          haptic="impact"
          disabled={heart !== 'idle'}
          onPress={() => void sendHeart()}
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
  error: {
    marginTop: spacing.sm,
    fontSize: fontSizes.body,
    color: colors.maroonDark,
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
