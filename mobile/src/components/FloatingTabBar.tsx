import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { PressableScale } from '@/components/PressableScale';
import { colors, fontSizes, fonts, motion, radii, shadows, spacing, tabBar } from '@/constants/theme';
import { playHaptic } from '@/lib/haptics';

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
            // Only a real switch ticks; re-pressing the current tab doesn't.
            playHaptic('selection');
            navigateToTab(route.key);
          }
        };

        const onLongPress = () => {
          emitter.emit({ type: 'tabLongPress', target: route.key });
        };

        return (
          <Tab
            key={route.key}
            focused={focused}
            label={label}
            accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
            testID={options.tabBarButtonTestID}
            icon={options.tabBarIcon?.({ focused, color, size: tabBar.iconSize })}
            onPress={onPress}
            onLongPress={onLongPress}
          />
        );
      })}
    </View>
  );
}

type TabProps = {
  focused: boolean;
  label: string;
  accessibilityLabel: string;
  testID?: string;
  icon: ReactNode;
  onPress: () => void;
  onLongPress: () => void;
};

// One tab. `progress` runs 0 (inactive) → 1 (active): the icon springs up to
// motion.tabIconScale and the pill grows in; leaving, both ease back. Reduce Motion: they
// jump straight to the new state.
function Tab({ focused, label, accessibilityLabel, testID, icon, onPress, onLongPress }: TabProps) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    const target = focused ? 1 : 0;
    if (reduceMotion) {
      progress.set(target);
    } else if (focused) {
      progress.set(withSpring(target, motion.spring));
    } else {
      progress.set(withTiming(target, { duration: motion.durations.tabOut, easing: motion.easeOut }));
    }
  }, [focused, reduceMotion, progress]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + (motion.tabIconScale - 1) * progress.get() }],
  }));

  const pillStyle = useAnimatedStyle(() => ({
    // Clamped: the spring overshoots 1 a touch.
    opacity: Math.min(progress.get(), 1),
    transform: [{ scale: motion.tabPillFromScale + (1 - motion.tabPillFromScale) * progress.get() }],
  }));

  return (
    <PressableScale
      role="tab"
      haptic="none"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: focused }}
      testID={testID}
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.tab}>
      <Animated.View pointerEvents="none" style={[styles.pill, pillStyle]} />
      <Animated.View style={iconStyle}>{icon}</Animated.View>
      <Text style={[styles.label, focused ? styles.labelActive : styles.labelInactive]}>{label}</Text>
    </PressableScale>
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
  // Active background, drawn behind the icon and label so it can grow in on its own.
  pill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: radii.tab,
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
