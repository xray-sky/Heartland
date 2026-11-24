import { StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { locationPin } from '@/constants/figmaSvgs';
import { colors, fonts, locationBanner, radii, spacing } from '@/constants/theme';

type Props = {
  // Where the player is ("University District, Seattle"). null while it's being looked up.
  label: string | null;
};

// The pill under the Discover title: a maroon pin and the player's current area.
// While the area loads it shows a soft placeholder bar instead of text.
export function LocationBanner({ label }: Props) {
  return (
    <View style={styles.pill} accessible accessibilityLabel={label == null ? 'Finding your location' : `You are in ${label}`}>
      <View style={styles.pin}>
        <SvgXml xml={locationPin} width={locationBanner.pinIcon.width} height={locationBanner.pinIcon.height} />
      </View>
      <View style={styles.name}>
        {label == null ? (
          <View style={styles.placeholder} testID="location-placeholder" />
        ) : (
          <Text style={styles.text} numberOfLines={1}>
            {label}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: locationBanner.height,
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.pill,
    borderWidth: locationBanner.borderWidth,
    borderColor: colors.maroon,
    backgroundColor: colors.cream,
    overflow: 'hidden',
  },
  pin: {
    width: locationBanner.height,
    height: locationBanner.height,
    marginLeft: -1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.maroon,
  },
  name: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
  },
  text: {
    fontFamily: fonts.heading,
    fontSize: locationBanner.fontSize,
    color: colors.maroonDark,
  },
  placeholder: {
    width: locationBanner.placeholderWidth,
    height: locationBanner.placeholderHeight,
    borderRadius: radii.pill,
    backgroundColor: colors.creamDeep,
  },
});
