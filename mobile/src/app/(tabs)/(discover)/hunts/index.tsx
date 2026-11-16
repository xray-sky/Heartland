import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/Button';
import { PostcardStack } from '@/components/PostcardStack';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { StackCounter } from '@/components/StackCounter';
import { colors, fontSizes, nearbyHunts, spacing } from '@/constants/theme';
import { getVisibleHunts, type Hunt } from '@/data/mockHunts';
import { redirectToLogin } from '@/lib/authRedirect';
import { getSession } from '@/lib/session';
import { shuffle } from '@/lib/shuffle';
import { startHunt } from '@/lib/startHunt';
import { useNearbyHunts } from '@/lib/useNearbyHunts';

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
  const [starting, setStarting] = useState(false);

  // Swiped cards go to the back, so the stack loops.
  const next = () => setTopIndex((index) => (index + 1) % hunts.length);

  // Shuffles the cards still to come, starting from the top one, and shows the new top card.
  const shuffleRemaining = () => {
    const remaining = [...hunts.slice(topIndex), ...hunts.slice(0, topIndex)];
    setOrder(shuffle(remaining).map((hunt) => hunt.id));
    setTopIndex(0);
  };

  const start = async (hunt: Hunt) => {
    const session = getSession();
    if (session == null) {
      redirectToLogin();
      return;
    }
    setStarting(true);
    try {
      await startHunt(session, hunt);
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
