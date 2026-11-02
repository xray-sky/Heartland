import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fontSizes, fontWeights, miniPostcard, radii, shadows } from '@/constants/theme';
import { huntDisplayName, type Hunt } from '@/data/mockHunts';
import { huntPhoto } from '@/lib/huntPhoto';

type Props = {
  hunt: Hunt;
  // Degrees. Rotated cards sit behind the front card and get a softer shadow.
  rotation?: number;
  style?: StyleProp<ViewStyle>;
};

export function MiniPostcard({ hunt, rotation = 0, style }: Props) {
  const rotated = rotation !== 0;

  return (
    <View
      style={[
        styles.card,
        rotated ? styles.shadowBack : styles.shadowFront,
        rotated && { transform: [{ rotate: `${rotation}deg` }] },
        style,
      ]}>
      <View style={styles.photo}>
        <Image
          source={huntPhoto(hunt.photoUri)}
          resizeMode="cover"
          style={rotated ? [styles.rotatedImage, { transform: [{ rotate: `${-rotation}deg` }] }] : styles.image}
        />
      </View>
      <Text style={styles.caption} numberOfLines={1}>
        {huntDisplayName(hunt)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    gap: miniPostcard.gap,
    paddingTop: miniPostcard.padding,
    paddingHorizontal: miniPostcard.padding,
    paddingBottom: miniPostcard.paddingBottom,
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  shadowFront: {
    boxShadow: [shadows.postcardFront],
  },
  shadowBack: {
    boxShadow: [shadows.postcard],
  },
  photo: {
    width: miniPostcard.photoWidth,
    height: miniPostcard.photoHeight,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.creamDeep,
  },
  image: {
    width: miniPostcard.photoWidth,
    height: miniPostcard.photoHeight,
  },
  rotatedImage: {
    ...miniPostcard.rotatedPhoto,
  },
  caption: {
    width: miniPostcard.photoWidth,
    fontSize: fontSizes.postcardCaption,
    fontWeight: fontWeights.semibold,
    color: colors.maroonDark,
  },
});
