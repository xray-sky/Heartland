import { useEffect, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { StackCard } from '@/components/StackCard';
import { huntStack } from '@/constants/theme';
import type { Hunt } from '@/data/mockHunts';

type Props = {
  // Visible hunts in deck order (see useHuntDeck).
  hunts: Hunt[];
  // Index of the hunt on top. The next ones cascade behind it, wrapping around.
  topIndex: number;
  // Swiping the top card off to the left moves on to the next hunt.
  onNext: () => void;
  // Swiping right brings back the previous hunt (when canGoBack), otherwise it bounces.
  onPrevious?: () => void;
  canGoBack?: boolean;
  // The top card was just brought back, so it comes in from the right.
  returning?: boolean;
  // Changes on every shuffle, so the cards riffle.
  shuffles?: number;
  style?: StyleProp<ViewStyle>;
};

const noop = () => {};

export function PostcardStack({
  hunts,
  topIndex,
  onNext,
  onPrevious = noop,
  canGoBack = false,
  returning = false,
  shuffles = 0,
  style,
}: Props) {
  // Cards in the first render appear as-is; cards that join later fade in.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);

  const cards = huntStack.cards
    .slice(0, hunts.length)
    .map((_, depth) => ({ depth, hunt: hunts[(topIndex + depth) % hunts.length] }));

  return (
    <View style={[styles.stack, style]}>
      {/* Back cards first so the top card renders last, on top. Keyed by hunt so cards keep their instance. */}
      {cards.reverse().map(({ hunt, depth }) => (
        <StackCard
          key={hunt.id}
          hunt={hunt}
          depth={depth}
          fadeIn={mounted.current}
          canGoNext={hunts.length > 1}
          canGoBack={canGoBack}
          returning={returning && depth === 0}
          riffleKey={shuffles}
          onSwiped={onNext}
          onPrevious={onPrevious}
          gestureTestID={depth === 0 ? 'top-card' : undefined}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    flex: 1,
    maxHeight: huntStack.maxHeight,
    alignItems: 'center',
  },
});
