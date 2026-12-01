import { useEffect, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { StackCard } from '@/components/StackCard';
import { huntStack } from '@/constants/theme';
import type { Hunt } from '@/data/mockHunts';
import type { SwipeDirection } from '@/lib/huntDeck';

type Props = {
  // Visible hunts in deck order (see useHuntDeck).
  hunts: Hunt[];
  // Index of the hunt on top. The next ones cascade behind it, wrapping around.
  topIndex: number;
  // Swiping the top card off either way moves on to the next hunt.
  onNext: (direction: SwipeDirection) => void;
  // The top card was just brought back (previous-card button), from this side.
  returnedFrom?: SwipeDirection | null;
  // Tapping the top card (starts its hunt). Leave out while a hunt is starting.
  onPressTop?: () => void;
  // Changes on every shuffle, so the cards riffle.
  shuffles?: number;
  style?: StyleProp<ViewStyle>;
};

export function PostcardStack({
  hunts,
  topIndex,
  onNext,
  returnedFrom = null,
  onPressTop,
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
          returnedFrom={depth === 0 ? returnedFrom : null}
          riffleKey={shuffles}
          onSwiped={onNext}
          onPress={depth === 0 ? onPressTop : undefined}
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
