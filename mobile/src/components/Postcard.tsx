import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fontSizes, fontWeights, fonts, postcard, radii, shadows } from '@/constants/theme';
import { huntDisplayName, type Hunt } from '@/data/mockHunts';
import { huntPhoto } from '@/lib/huntPhoto';

type Props = {
  hunt: Hunt;
  // Small label above the name.
  label?: string;
  // Footer text on the left. Defaults to the distance, when known.
  detail?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

// Full-size hunt postcard. Give it a fixed height and the photo shrinks to fit.
export function Postcard({ hunt, label = 'Explore', detail, style, testID }: Props) {
  const name = huntDisplayName(hunt);
  const footerLeft = detail ?? (hunt.distanceMiles != null ? `${hunt.distanceMiles} mi away` : undefined);

  return (
    <View style={[styles.card, style]} testID={testID}>
      <Image
        source={huntPhoto(hunt.photoUri)}
        accessibilityLabel={`Photo of ${name}`}
        resizeMode="cover"
        style={styles.photo}
      />
      <View style={styles.info}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.submitter}>by {hunt.submitter}</Text>
      </View>
      <View style={styles.divider} />
      <View style={styles.footer}>
        {footerLeft != null && <Text style={styles.detail}>{footerLeft}</Text>}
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
  detail: {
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
