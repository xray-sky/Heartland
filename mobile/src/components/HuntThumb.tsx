import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { activeHunt, colors, fontSizes, fontWeights, postcard, radii, shadows } from '@/constants/theme';
import { huntDisplayName, type Hunt } from '@/data/mockHunts';
import { huntPhoto } from '@/lib/huntPhoto';

type Props = {
  hunt: Hunt;
  style?: StyleProp<ViewStyle>;
};

// Small postcard (photo + name) for the hunt you're on. Same frame as Postcard.
export function HuntThumb({ hunt, style }: Props) {
  return (
    <View style={[styles.card, style]}>
      <Image source={huntPhoto(hunt.photoUri)} resizeMode="cover" style={styles.photo} />
      <Text style={styles.name} numberOfLines={1}>
        {huntDisplayName(hunt)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: activeHunt.cardWidth,
    gap: postcard.gap,
    paddingTop: postcard.padding,
    paddingHorizontal: postcard.padding,
    paddingBottom: postcard.paddingBottom,
    borderRadius: radii.postcard,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    boxShadow: [shadows.card],
  },
  photo: {
    ...activeHunt.cardPhoto,
    borderRadius: radii.hairline,
    backgroundColor: colors.creamDeep,
  },
  name: {
    fontSize: fontSizes.caption,
    fontWeight: fontWeights.bold,
    color: colors.maroonDark,
  },
});
