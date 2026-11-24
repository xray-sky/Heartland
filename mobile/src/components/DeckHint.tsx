import { StyleSheet, Text, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { PressableScale } from '@/components/PressableScale';
import { colors, deckHint, fontSizes, fontWeights, radii } from '@/constants/theme';
import { SWIPE_HINT } from '@/lib/huntDeck';

type Props = {
  // There is a card to go back to.
  canGoBack: boolean;
  onPrevious: () => void;
  // For the hint text (e.g. its colour and alignment on each screen).
  hintStyle?: StyleProp<TextStyle>;
  style?: StyleProp<ViewStyle>;
};

// Under the hunt stack: "swipe ↔ to see next" at the top of the stack, then, once the player
// has swiped, a small "‹ Previous card" button in its place.
export function DeckHint({ canGoBack, onPrevious, hintStyle, style }: Props) {
  if (!canGoBack) {
    return <Text style={[styles.hint, hintStyle]}>{SWIPE_HINT}</Text>;
  }
  return (
    <PressableScale
      role="button"
      accessibilityLabel="Previous card"
      hitSlop={deckHint.hitSlop}
      onPress={onPrevious}
      style={[styles.button, style]}>
      <Text style={styles.label}>‹ Previous card</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  hint: {
    fontSize: fontSizes.small,
    color: colors.muted,
  },
  button: {
    alignSelf: 'center',
    paddingHorizontal: deckHint.paddingX,
    paddingVertical: deckHint.paddingY,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  label: {
    fontSize: fontSizes.small,
    fontWeight: fontWeights.semibold,
    color: colors.maroon,
  },
});
