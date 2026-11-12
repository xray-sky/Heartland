import { Image, StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { stampPerforation } from '@/constants/figmaSvgs';
import { colors, fontSizes, fontWeights, shadows, stamp } from '@/constants/theme';
import { huntDisplayName } from '@/data/mockHunts';
import type { ProfileSpot } from '@/data/mockProfile';
import { huntPhoto } from '@/lib/huntPhoto';

type Props = {
  spot: ProfileSpot;
};

// A spot as a postage stamp in the Me stamp book: photo, name, hearts and finds,
// with a perforated edge punched in the stamp book's cream.
export function Stamp({ spot }: Props) {
  const name = huntDisplayName(spot);
  const meta = spot.finds == null ? `♡ ${spot.hearts}` : `♡ ${spot.hearts} · ${spot.finds} finds`;

  return (
    <View style={styles.stamp} testID={`stamp-${spot.id}`}>
      <Image source={huntPhoto(spot.photoUri)} accessibilityLabel={`Photo of ${name}`} resizeMode="cover" style={styles.photo} />
      <Text style={styles.name} numberOfLines={1}>
        {name}
      </Text>
      <Text style={styles.meta} numberOfLines={1}>
        {meta}
      </Text>
      <View pointerEvents="none" style={styles.perforation}>
        <SvgXml xml={stampPerforation} width={100} height={134} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stamp: {
    width: stamp.width,
    height: stamp.height,
    padding: stamp.inset,
    overflow: 'hidden',
    backgroundColor: colors.white,
    boxShadow: [shadows.stamp],
  },
  photo: {
    ...stamp.photo,
    borderRadius: stamp.photoRadius,
    backgroundColor: colors.creamDeep,
  },
  name: {
    marginTop: stamp.nameGap,
    fontSize: fontSizes.postcardCaption,
    fontWeight: fontWeights.semibold,
    color: colors.maroonDark,
  },
  meta: {
    marginTop: stamp.metaGap,
    fontSize: fontSizes.stampMeta,
    fontWeight: fontWeights.medium,
    color: colors.muted,
  },
  perforation: {
    position: 'absolute',
    left: stamp.perforationOffset,
    top: stamp.perforationOffset,
  },
});
