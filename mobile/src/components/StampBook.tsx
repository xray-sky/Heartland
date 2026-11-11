import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Stamp } from '@/components/Stamp';
import { colors, fontSizes, fontWeights, radii, stamp, stampBook } from '@/constants/theme';
import type { ProfileSpot } from '@/data/mockProfile';

type Props = {
  spots: ProfileSpot[];
  // Adds a dashed "+ Post a spot" slot after the stamps.
  onPostSpot?: () => void;
  page?: number;
  style?: StyleProp<ViewStyle>;
};

// Always leave at least one empty row to fill, and never show fewer than two rows.
export function slotCount(filled: number): number {
  const rows = Math.max(2, Math.ceil(filled / stampBook.columns) + 1);
  return rows * stampBook.columns;
}

export function StampBook({ spots, onPostSpot, page = 1, style }: Props) {
  const filled = spots.length + (onPostSpot ? 1 : 0);
  const empty = slotCount(filled) - filled;

  return (
    <View style={[styles.book, style]}>
      <Text style={styles.label}>{`STAMP BOOK · PAGE ${page}`}</Text>
      <View style={styles.grid}>
        {spots.map((spot) => (
          <Stamp key={spot.id} spot={spot} />
        ))}
        {onPostSpot && (
          <Pressable
            role="button"
            accessibilityLabel="Post a spot"
            onPress={onPostSpot}
            style={({ pressed }) => [styles.slot, styles.postSlot, pressed && styles.pressed]}>
            <Text style={styles.plus}>+</Text>
            <Text style={styles.postLabel}>Post a spot</Text>
          </Pressable>
        )}
        {Array.from({ length: empty }, (_, i) => (
          <View key={`empty-${i}`} testID="stamp-slot-empty" style={[styles.slot, styles.emptySlot]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  book: {
    gap: stampBook.gap,
    padding: stampBook.padding,
    overflow: 'hidden',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.cream,
  },
  label: {
    fontSize: fontSizes.postcardCaption,
    fontWeight: fontWeights.semibold,
    letterSpacing: stampBook.labelTracking,
    color: colors.maroonLabel,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: stampBook.rowGap,
    columnGap: stampBook.columnGap,
  },
  slot: {
    width: stamp.width,
    height: stamp.height,
    borderRadius: radii.postcard,
    borderWidth: stamp.slotBorderWidth,
    borderStyle: 'dashed',
  },
  emptySlot: {
    borderColor: colors.line,
  },
  postSlot: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: stampBook.postSlotGap,
    borderColor: colors.maroonDash,
    backgroundColor: colors.whiteSoft,
  },
  pressed: {
    opacity: 0.85,
  },
  plus: {
    fontSize: fontSizes.stampAdd,
    fontWeight: fontWeights.medium,
    color: colors.maroon,
  },
  postLabel: {
    fontSize: fontSizes.postcardCaption,
    fontWeight: fontWeights.semibold,
    color: colors.maroon,
  },
});
