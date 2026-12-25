import { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useLayout } from '../lib/responsive';
import { useTheme } from '../theme/ThemeProvider';

/** Space the floating pill tab bar takes at the bottom of phone screens. */
export const TAB_BAR_SPACE = 104;

interface Props {
  children: ReactNode;
  /** Mint gradient header from the design. */
  gradient?: boolean;
  /** Leave room for the bottom tab bar (tab screens only). */
  tabBar?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  scroll?: boolean;
  testID?: string;
}

/**
 * Page wrapper used by every screen: safe areas, pull-to-refresh, and a centred
 * column that never gets wider than is comfortable to read on tablets.
 */
export function Screen({ children, gradient = true, tabBar = false, refreshing, onRefresh, scroll = true, testID }: Props) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const bottom = (tabBar && !layout.useRail ? TAB_BAR_SPACE : 24) + insets.bottom;

  const content = (
    <View style={[styles.column, { maxWidth: layout.contentMaxWidth, paddingHorizontal: layout.gutter, paddingTop: insets.top + 16, paddingBottom: bottom }]}>
      {children}
    </View>
  );

  return (
    <View testID={testID} style={[styles.fill, { backgroundColor: c.bg }]}>
      {gradient ? (
        <Svg style={StyleSheet.absoluteFill} height={420} width="100%" preserveAspectRatio="none" accessible={false}>
          <Defs>
            <LinearGradient id="hdr" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={c.headerTop} />
              <Stop offset="0.55" stopColor={c.headerMid} />
              <Stop offset="1" stopColor={c.bg} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="420" fill="url(#hdr)" />
        </Svg>
      ) : null}
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.mintInk} /> : undefined}
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center' },
  column: { width: '100%', alignSelf: 'center', gap: 16 },
});
