import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { HeartButton } from '@/components/HeartButton';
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

// Found It: reveals the postcard of the hunt that was started (same id as Active Hunt).
// `elapsed` (seconds) comes from /verify.
export default function FoundItScreen() {
  const { id, elapsed } = useLocalSearchParams<{ id: string; elapsed?: string }>();
  const hunt = findHunt(id);
  // Optimistic: true the moment it's tapped, back to false if /heart fails.
  const [hearted, setHearted] = useState(false);
  const [heartError, setHeartError] = useState<string | null>(null);
  // Set synchronously, so a fast double tap can't send two hearts before the re-render.
  const heartInFlight = useRef(false);

  if (hunt == null) {
    return (
      <Screen>
        <ScreenTitle title="You found it!" accent />
        <HuntNotFound onBack={backToDiscover} />
      </Screen>
    );
  }

  // One heart per visit. The heart fills and the count goes up straight away, then /heart is
  // sent; if it fails, both roll back and the error is shown so the player can try again.
  const sendHeart = async () => {
    if (hearted || heartInFlight.current) {
      return;
    }
    const session = getSession();
    if (session == null) {
      redirectToLogin();
      return;
    }
    heartInFlight.current = true;
    setHearted(true);
    setHeartError(null);
    try {
      await heartSpot(session, hunt.id);
    } catch (caught) {
      heartInFlight.current = false;
      setHearted(false);
      if (handleUnauthorized(caught)) {
        return;
      }
      setHeartError(caught instanceof ApiError ? caught.message : "Couldn't heart this spot.");
    }
  };

  return (
    <Screen>
      <ScreenTitle title="You found it!" accent />
      <Postcard
        hunt={hearted ? { ...hunt, hearts: hunt.hearts + 1 } : hunt}
        label="Found!"
        style={styles.card}
        testID="found-postcard"
      />
      <Text style={styles.message}>{foundMessage(hunt, elapsed)}</Text>
      {heartError != null && (
        <Text style={styles.error} role="alert">
          {heartError}
        </Text>
      )}
      <View style={styles.actions}>
        <HeartButton hearted={hearted} disabled={hearted} onPress={() => void sendHeart()} style={styles.action} />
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
