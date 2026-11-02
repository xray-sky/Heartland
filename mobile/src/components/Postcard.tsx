import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fontSizes, fontWeights, fonts, postcard, radii, shadows } from '@/constants/theme';
import { huntDisplayName, type Hunt } from '@/data/mockHunts';
import { huntPhoto } from '@/lib/huntPhoto';

type Props = {
  hunt: Hunt;
  style?: StyleProp<ViewStyle>;
};

// Full-size hunt postcard. Give it a fixed height and the photo shrinks to fit.
export function Postcard({ hunt, style }: Props) {
  return (
    <View style={[styles.card, style]}>
      <Image source={huntPhoto(hunt.photoUri)} resizeMode="cover" style={styles.photo} />
      <View style={styles.info}>
        <Text style={styles.label}>Explore</Text>
        <Text style={styles.name} numberOfLines={1}>
          {huntDisplayName(hunt)}
        </Text>
        <Text style={styles.submitter}>by {hunt.submitter}</Text>
      </View>
      <View style={styles.divider} />
      <View style={styles.footer}>
        {hunt.distanceMiles != null && <Text style={styles.distance}>{hunt.distanceMiles} mi away</Text>}
        <Text style={styles.likes}>{hunt.hearts} likes</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: postcard.width,
    gap: postcard.gap,
    paddingTop: postcard.padding,
    paddingHorizontal: postcard.padding,
    paddingBottom: postcard.paddingBottom,
    overflow: 'hidden',
    borderRadius: radii.postcard,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    boxShadow: [shadows.card],
  },
  photo: {
    width: '100%',
    height: postcard.photoHeight,
    flexShrink: 1,
    borderRadius: radii.hairline,
    backgroundColor: colors.creamDeep,
  },
  info: {
    gap: postcard.infoGap,
  },
  label: {
    fontSize: fontSizes.caption,
    fontWeight: fontWeights.semibold,
    color: colors.maroon,
  },
  name: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.postcardTitle,
    color: colors.maroonDark,
  },
  submitter: {
    fontSize: fontSizes.meta,
    color: colors.muted,
  },
  divider: {
    height: 1,
    backgroundColor: colors.line,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  distance: {
    fontSize: fontSizes.small,
    fontWeight: fontWeights.medium,
    color: colors.maroonDark,
  },
  likes: {
    marginLeft: 'auto',
    fontSize: fontSizes.small,
    fontWeight: fontWeights.semibold,
    color: colors.maroon,
  },
});
