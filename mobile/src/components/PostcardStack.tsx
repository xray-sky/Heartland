import { useEffect, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { StackCard } from '@/components/StackCard';
import { huntStack } from '@/constants/theme';
import type { Hunt } from '@/data/mockHunts';

type Props = {
  // Visible hunts (see getVisibleHunts) in their original order.
  hunts: Hunt[];
  // Index of the hunt on top. The next ones cascade behind it, wrapping around.
  topIndex: number;
  // Swiping the top card away moves on to the next hunt.
  onNext: () => void;
  style?: StyleProp<ViewStyle>;
};

export function PostcardStack({ hunts, topIndex, onNext, style }: Props) {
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
        <StackCard key={hunt.id} hunt={hunt} depth={depth} fadeIn={mounted.current} onSwiped={onNext} />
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
