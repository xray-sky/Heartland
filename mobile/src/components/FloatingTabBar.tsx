import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontSizes, fonts, radii, shadows, spacing, tabBar } from '@/constants/theme';

export function FloatingTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View role="tablist" style={[styles.bar, { bottom: insets.bottom + tabBar.inset }]}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const focused = index === state.index;
        const color = focused ? colors.maroon : colors.muted;
        const label =
          typeof options.tabBarLabel === 'string' ? options.tabBarLabel : (options.title ?? route.name);

        const onPress = () => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        const onLongPress = () => {
          emitter.emit({ type: 'tabLongPress', target: route.key });
        };

        return (
          <Pressable
            key={route.key}
            role="tab"
            accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
            accessibilityState={{ selected: focused }}
            testID={options.tabBarButtonTestID}
            onPress={onPress}
            onLongPress={onLongPress}
            style={[styles.tab, focused && styles.tabActive]}>
            {options.tabBarIcon?.({ focused, color, size: tabBar.iconSize })}
            <Text style={[styles.label, focused ? styles.labelActive : styles.labelInactive]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: tabBar.inset,
    right: tabBar.inset,
    height: tabBar.height,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    backgroundColor: colors.white,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    boxShadow: [shadows.floating],
  },
  tab: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.tab,
  },
  tabActive: {
    backgroundColor: colors.maroonTint,
  },
  label: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.tabLabel,
  },
  labelActive: {
    color: colors.maroon,
  },
  labelInactive: {
    color: colors.muted,
  },
});
