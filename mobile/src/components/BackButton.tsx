import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, spacing, tabBar } from '@/constants/theme';

// Left-arrow button that pops the current stack screen.
export function BackButton() {
  return (
    <Pressable
      role="button"
      accessibilityLabel="Back"
      hitSlop={spacing.sm}
      onPress={() => router.back()}
      style={styles.button}>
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
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'flex-start',
  },
});
