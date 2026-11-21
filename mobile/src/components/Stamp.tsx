import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { stampPerforation } from '@/constants/figmaSvgs';
import { colors, fontSizes, fontWeights, shadows, stamp } from '@/constants/theme';
import { huntDisplayName } from '@/data/mockHunts';
import type { ProfileSpot } from '@/lib/useProfile';
import { formatElapsed } from '@/lib/formatElapsed';
import { huntPhoto } from '@/lib/huntPhoto';

type Props = {
  spot: ProfileSpot;
};

// Second line: hearts (and finds) for a posted spot, the time taken for a find.
function metaLine(spot: ProfileSpot): string {
  if (spot.hearts != null) {
    return spot.finds == null ? `♡ ${spot.hearts}` : `♡ ${spot.hearts} · ${spot.finds} finds`;
  }
  return spot.elapsedSeconds == null ? '' : `Found in ${formatElapsed(spot.elapsedSeconds)}`;
}

// A spot as a postage stamp in the Me stamp book: photo, name and a meta line, with a
// perforated edge punched in the stamp book's cream. A missing or broken photo shows the
// creamDeep placeholder.
export function Stamp({ spot }: Props) {
  const name = huntDisplayName(spot);
  // Remembers which photo failed, so a new photoUri gets a fresh try.
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const showPhoto = spot.photoUri !== '' && failedUri !== spot.photoUri;

  return (
    <View style={styles.stamp} testID={`stamp-${spot.id}`}>
      {showPhoto ? (
        <Image
          source={huntPhoto(spot.photoUri)}
          accessibilityLabel={`Photo of ${name}`}
          resizeMode="cover"
          onError={() => setFailedUri(spot.photoUri)}
          style={styles.photo}
        />
      ) : (
        <View accessibilityLabel={`No photo of ${name}`} testID="stamp-photo-placeholder" style={styles.photo} />
      )}
      <Text style={styles.name} numberOfLines={1}>
        {name}
      </Text>
      <Text style={styles.meta} numberOfLines={1}>
        {metaLine(spot)}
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
