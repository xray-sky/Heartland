// src/components/FloatingTabBar.tsx
import type { ComponentProps } from 'react';
import type { Tabs } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/theme';
 
type IoniconName = keyof typeof Ionicons.glyphMap;

type TabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>['tabBar']>
>[0];
 
// Keyed by route file name: index.tsx, post.tsx, ranks.tsx, me.tsx
const ICONS: Record<string, { idle: IoniconName; active: IoniconName }> = {
  index: { idle: 'search-outline', active: 'search' },
  post: { idle: 'camera-outline', active: 'camera' },
  ranks: { idle: 'stats-chart-outline', active: 'stats-chart' },
  me: { idle: 'person-circle-outline', active: 'person-circle' },
};
 
export function FloatingTabBar({ state, descriptors, emitter, navigateToTab, insets }: TabBarProps) { 
  return (
    <View
      style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) }]}
      pointerEvents="box-none" // taps outside the pill fall through to the screen
    >
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label = options.title ?? route.name;
          const focused = state.index === index;
          const icon = ICONS[route.name] ?? ICONS.index;
          const tint = focused ? colors.maroon : colors.muted;
 
          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };
 
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              style={[styles.tab, focused && styles.tabActive]}
            >
              <Ionicons name={focused ? icon.active : icon.idle} size={22} color={tint} />
              <Text style={[styles.label, { color: tint, fontWeight: focused ? '600' : '500' }]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
 
const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 20,
    right: 20,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    padding: 6,
    borderWidth: 1,
    borderColor: colors.line,
    // iOS shadow
    shadowColor: colors.maroonDark,
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    // Android shadow
    elevation: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 999,
    gap: 2,
  },
  tabActive: {
    backgroundColor: `${colors.maroon}1A`, // ~10% tint; swap for a solid pale pink token if you have one
  },
  label: {
    fontSize: 11,
  },
});