import Tabs from 'expo-router/js-tabs';
import { useLayout } from '../../src/lib/responsive';
import { TabBar } from '../../src/ui/TabBar';

export default function TabsLayout() {
  const layout = useLayout();
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, tabBarPosition: layout.useRail ? 'left' : 'bottom' }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="community" />
      <Tabs.Screen name="map" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
