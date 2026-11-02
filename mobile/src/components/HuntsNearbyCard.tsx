import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { MiniPostcard } from '@/components/MiniPostcard';
import { colors, fontSizes, fonts, huntsNearbyCard, postcardStack, radii, spacing } from '@/constants/theme';
import { huntDisplayName, type Hunt } from '@/data/mockHunts';

type Props = {
  // Visible (not yet completed) hunts.
  hunts: Hunt[];
  onOpen: () => void;
};

// Uses the hunt with the smallest distanceMiles; falls back to the first hunt if none have one.
function closestHunt(hunts: Hunt[]): Hunt | undefined {
  const withDistance = hunts.filter((hunt) => hunt.distanceMiles != null);
  if (withDistance.length === 0) {
    return hunts[0];
  }
  return withDistance.reduce((a, b) => (b.distanceMiles! < a.distanceMiles! ? b : a));
}

function closestLabel(hunt: Hunt): string {
  const name = huntDisplayName(hunt);
  return hunt.distanceMiles != null ? `Closest: ${name}, ${hunt.distanceMiles} mi` : `Closest: ${name}`;
}

export function HuntsNearbyCard({ hunts, onOpen }: Props) {
  const closest = closestHunt(hunts);
  // Draw back cards first so the front card ends up on top.
  const stack = hunts.slice(0, postcardStack.cards.length).map((hunt, index) => ({ hunt, ...postcardStack.cards[index] }));

  return (
    <View style={styles.card}>
      <View style={styles.stack}>
        {stack.reverse().map(({ hunt, left, top, rotation }) => (
          <MiniPostcard key={hunt.id} hunt={hunt} rotation={rotation} style={{ left, top }} />
        ))}
      </View>
      <View style={styles.info}>
        <Text style={styles.title}>
          {hunts.length} {hunts.length === 1 ? 'hunt' : 'hunts'} nearby
        </Text>
        {closest != null && <Text style={styles.closest}>{closestLabel(closest)}</Text>}
        <Button label="Open hunts" onPress={onOpen} style={styles.button} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    height: huntsNearbyCard.height,
    flexDirection: 'row',
    overflow: 'hidden',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.cream,
  },
  stack: {
    width: postcardStack.width,
  },
  info: {
    flex: 1,
    gap: huntsNearbyCard.infoGap,
    paddingTop: huntsNearbyCard.infoTop,
    paddingRight: spacing.md,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.cardTitle,
    color: colors.maroonDark,
  },
  closest: {
    fontSize: fontSizes.meta,
    color: colors.muted,
  },
  button: {
    marginTop: huntsNearbyCard.buttonGap,
  },
});
