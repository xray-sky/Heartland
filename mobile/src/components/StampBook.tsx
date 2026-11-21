import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Button } from '@/components/Button';
import { PressableScale } from '@/components/PressableScale';
import { Stamp } from '@/components/Stamp';
import { colors, fontSizes, fontWeights, fonts, radii, spacing, stamp, stampBook } from '@/constants/theme';
import type { ProfileSpot } from '@/lib/useProfile';

// Shown inside the book, above the slots, while it has no stamps.
export type StampBookEmpty = {
  title: string;
  hint: string;
  // Optional button under the hint, e.g. "Find a hunt".
  action?: { label: string; onPress: () => void };
};

type Props = {
  spots: ProfileSpot[];
  // Adds a dashed "+ Post a spot" slot after the stamps.
  onPostSpot?: () => void;
  empty?: StampBookEmpty;
  page?: number;
  style?: StyleProp<ViewStyle>;
};

// Always leave at least one empty row to fill, and never show fewer than two rows.
export function slotCount(filled: number): number {
  const rows = Math.max(2, Math.ceil(filled / stampBook.columns) + 1);
  return rows * stampBook.columns;
}

export function StampBook({ spots, onPostSpot, empty: emptyState, page = 1, style }: Props) {
  const filled = spots.length + (onPostSpot ? 1 : 0);
  const empty = slotCount(filled) - filled;

  return (
    <View style={[styles.book, style]}>
      <Text style={styles.label}>{`STAMP BOOK · PAGE ${page}`}</Text>
      {spots.length === 0 && emptyState != null && (
        <View testID="stamp-book-empty" style={styles.emptyState}>
          <Text role="heading" style={styles.emptyTitle}>
            {emptyState.title}
          </Text>
          <Text style={styles.emptyHint}>{emptyState.hint}</Text>
          {emptyState.action != null && (
            <Button label={emptyState.action.label} variant="secondary" onPress={emptyState.action.onPress} />
          )}
        </View>
      )}
      <View style={styles.grid}>
        {spots.map((spot) => (
          <Stamp key={spot.id} spot={spot} />
        ))}
        {onPostSpot && (
          <PressableScale
            role="button"
            accessibilityLabel="Post a spot"
            onPress={onPostSpot}
            style={({ pressed }) => [styles.slot, styles.postSlot, pressed && styles.pressed]}>
            <Text style={styles.plus}>+</Text>
            <Text style={styles.postLabel}>Post a spot</Text>
          </PressableScale>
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
  emptyState: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  emptyTitle: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.section,
    color: colors.maroonDark,
  },
  emptyHint: {
    fontSize: fontSizes.body,
    color: colors.muted,
    textAlign: 'center',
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
