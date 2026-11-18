import { router } from 'expo-router';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path, SvgXml } from 'react-native-svg';

import { PressableScale } from '@/components/PressableScale';
import { backChevron } from '@/constants/figmaSvgs';
import { colors, radii, spacing, tabBar, userSettings } from '@/constants/theme';

type Props = {
  // arrow: dark left arrow (Nearby Hunts). chevron: maroon "<" in a 44pt target (User Settings).
  variant?: 'arrow' | 'chevron';
  style?: StyleProp<ViewStyle>;
};

// Button that pops the current stack screen.
export function BackButton({ variant = 'arrow', style }: Props) {
  return (
    <PressableScale
      role="button"
      accessibilityLabel="Back"
      hitSlop={spacing.sm}
      onPress={() => router.back()}
      style={[variant === 'chevron' ? styles.chevron : styles.arrow, style]}>
      {variant === 'chevron' ? (
        <SvgXml xml={backChevron} width={24} height={24} />
      ) : (
        <Svg
          width={tabBar.iconSize}
          height={tabBar.iconSize}
          viewBox="0 0 24 24"
          fill="none"
          stroke={colors.maroonDark}
          strokeWidth={tabBar.strokeActive}
          strokeLinecap="round"
          strokeLinejoin="round">
          <Path d="M19 12H5M11 6l-6 6 6 6" />
        </Svg>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  arrow: {
    alignSelf: 'flex-start',
  },
  chevron: {
    width: userSettings.backSize,
    height: userSettings.backSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.tab,
  },
});
