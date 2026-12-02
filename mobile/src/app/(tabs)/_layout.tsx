import { Tabs, type BottomTabNavigationOptions } from 'expo-router/js-tabs';

import { FloatingTabBar } from '@/components/FloatingTabBar';
import { TabIcon, type TabIconName } from '@/components/TabIcon';
import { tabBar } from '@/constants/theme';

function icon(name: TabIconName): BottomTabNavigationOptions['tabBarIcon'] {
  const TabBarIcon: NonNullable<BottomTabNavigationOptions['tabBarIcon']> = ({ focused, color }) => (
    <TabIcon name={name} color={color} strokeWidth={focused ? tabBar.strokeActive : tabBar.strokeInactive} />
  );
  return TabBarIcon;
}

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <FloatingTabBar {...props} />}>
      <Tabs.Screen name="(discover)" options={{ title: 'Discover', tabBarIcon: icon('discover') }} />
      <Tabs.Screen name="post" options={{ title: 'Post', tabBarIcon: icon('post') }} />
      <Tabs.Screen name="ranks" options={{ title: 'Ranks', tabBarIcon: icon('ranks') }} />
      <Tabs.Screen name="me" options={{ title: 'Me', tabBarIcon: icon('me') }} />
    </Tabs>
  );
}
