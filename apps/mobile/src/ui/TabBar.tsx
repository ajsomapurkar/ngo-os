import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLayout } from '../lib/responsive';
import { useSettings } from '../state/settings';
import { useTheme } from '../theme/ThemeProvider';
import { Icon, IconName } from './Icon';
import { T } from './kit';

const TABS: Record<string, { icon: IconName; key: 'nav.home' | 'nav.community' | 'nav.map' | 'nav.profile' }> = {
  index: { icon: 'home', key: 'nav.home' },
  community: { icon: 'community', key: 'nav.community' },
  map: { icon: 'map', key: 'nav.map' },
  profile: { icon: 'profile', key: 'nav.profile' },
};

/** Floating pill on phones; a side rail with labels on large tablets. */
export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const { c } = useTheme();
  const { t } = useSettings();
  const insets = useSafeAreaInsets();
  const layout = useLayout();

  const items = state.routes.map((route, index) => {
    const meta = TABS[route.name];
    if (!meta) return null;
    const focused = state.index === index;
    const onPress = () => {
      if (!focused) navigateToTab(route.key);
    };
    return (
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={t(meta.key)}
        onPress={onPress}
        style={layout.useRail ? [styles.railItem, focused && { backgroundColor: c.mintSoft }] : styles.item}
      >
        <Icon name={meta.icon} color={focused ? c.ink : c.textMuted} filled={focused} />
        {layout.useRail ? (
          <T weight={focused ? '700' : '500'} color={focused ? c.text : c.textMuted}>{t(meta.key)}</T>
        ) : (
          <View style={[styles.dot, { backgroundColor: focused ? c.mint : 'transparent' }]} />
        )}
      </Pressable>
    );
  });

  if (layout.useRail) {
    return (
      <View style={[styles.rail, { backgroundColor: c.surface, borderRightColor: c.border, paddingTop: insets.top + 24 }]}>
        <View style={[styles.brand, { backgroundColor: c.ink }]}>
          <T weight="800" color="#92F5DD">N</T>
        </View>
        {items}
      </View>
    );
  }

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) + 8, paddingHorizontal: layout.gutter - 4 }]}>
      <View style={[styles.pill, { backgroundColor: c.surface, shadowColor: c.shadow, maxWidth: 520 }]}>{items}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  pill: { width: '100%', flexDirection: 'row', justifyContent: 'space-around', padding: 6, borderRadius: 34, shadowOpacity: 1, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  item: { width: 56, height: 54, alignItems: 'center', justifyContent: 'center', gap: 4 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  rail: { width: 220, borderRightWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, gap: 6 },
  railItem: { height: 52, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14 },
  brand: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 20, marginLeft: 6 },
});
