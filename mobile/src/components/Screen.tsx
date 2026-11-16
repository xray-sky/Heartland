import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing, tabBar } from '@/constants/theme';

type Props = {
  children: ReactNode;
  // Every screen uses cream (the default) today; white is kept for screens with cream cards
  // that need more contrast.
  background?: 'cream' | 'white';
};

// Standard screen wrapper: top safe area, cream background, side padding,
// and enough bottom padding to clear the floating tab bar.
export function Screen({ children, background = 'cream' }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        background === 'white' && styles.white,
        {
          paddingTop: insets.top + spacing.md,
          paddingBottom: insets.bottom + tabBar.inset + tabBar.height + spacing.md,
        },
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.cream,
  },
  white: {
    backgroundColor: colors.white,
  },
});
