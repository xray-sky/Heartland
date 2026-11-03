import { StyleSheet, Text, View } from 'react-native';

import { colors, fontSizes, fontWeights, nearbyHunts, radii, spacing } from '@/constants/theme';

type Props = {
  // 1-based position of the top card.
  position: number;
  total: number;
};

// "1 of 12 · swipe ↔ to shuffle"
export function StackCounter({ position, total }: Props) {
  return (
    <View style={styles.row}>
      <Text style={styles.count}>
        {position} of {total}
      </Text>
      <View style={styles.dot} />
      <Text style={styles.hint}>swipe ↔ to shuffle</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  count: {
    fontSize: fontSizes.small,
    fontWeight: fontWeights.semibold,
    color: colors.maroon,
  },
  dot: {
    width: nearbyHunts.counterDot,
    height: nearbyHunts.counterDot,
    borderRadius: radii.hairline,
    backgroundColor: colors.line,
  },
  hint: {
    fontSize: fontSizes.small,
    color: colors.muted,
  },
});
