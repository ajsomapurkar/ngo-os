import { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Switch,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { useSettings } from '../state/settings';
import { useTheme } from '../theme/ThemeProvider';
import { font, radius, TOUCH } from '../theme/tokens';
import { Icon, IconName } from './Icon';

type Variant = keyof typeof font;

export function T({
  children,
  v = 'body',
  weight = '400',
  color,
  style,
  numberOfLines,
  role,
}: {
  children: ReactNode;
  v?: Variant;
  weight?: '400' | '500' | '600' | '700' | '800';
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  role?: 'header';
}) {
  const { c, scale } = useTheme();
  return (
    <Text
      accessibilityRole={role}
      numberOfLines={numberOfLines}
      maxFontSizeMultiplier={1.6}
      style={[{ fontSize: Math.round(font[v] * scale), fontWeight: weight, color: color ?? c.text }, style]}
    >
      {children}
    </Text>
  );
}

export function Card({ children, style, onPress, label }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string }) {
  const { c } = useTheme();
  const base = [styles.card, { backgroundColor: c.surface, shadowColor: c.shadow }, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [base, pressed && { opacity: 0.85 }]}>
      {children}
    </Pressable>
  );
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  icon,
  disabled,
  loading,
  style,
  testID,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'ink' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const { c } = useTheme();
  const bg = kind === 'primary' ? c.mint : kind === 'ink' ? c.ink : c.surface;
  const fg = kind === 'primary' ? '#14112B' : kind === 'ink' ? c.onInk : kind === 'danger' ? c.danger : c.text;
  const off = disabled || loading;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor: kind === 'secondary' || kind === 'danger' ? c.border : bg, opacity: off ? 0.5 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <T weight="700" color={fg}>{label}</T>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, badge, tone = 'surface' }: { icon: IconName; label: string; onPress: () => void; badge?: number; tone?: 'surface' | 'glass' }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge} new` : label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.iconBtn,
        tone === 'glass' ? { backgroundColor: 'rgba(255,255,255,0.35)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' } : { backgroundColor: c.surface },
        badge ? { width: undefined, paddingHorizontal: 14, gap: 6, flexDirection: 'row' } : null,
        pressed && { opacity: 0.8 },
      ]}
    >
      <Icon name={icon} size={20} color={tone === 'glass' ? '#fff' : c.text} filled={icon === 'bell'} />
      {badge ? <T weight="700">{String(badge)}</T> : null}
    </Pressable>
  );
}

export function Chips<V extends string>({ options, value, onChange, label }: { options: { value: V; label: string }[]; value: V; onChange: (v: V) => void; label: string }) {
  const { c } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.chips}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[styles.chip, { backgroundColor: on ? c.ink : c.surface }]}
          >
            <T v="small" weight={on ? '700' : '600'} color={on ? c.onInk : c.textMuted}>{o.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Avatar({ initials, bg, fg = '#14112B', size = 44, label }: { initials: string; bg: string; fg?: string; size?: number; label?: string }) {
  return (
    <View accessible={!!label} accessibilityLabel={label} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: fg, fontWeight: '800', fontSize: Math.round(size * 0.32) }}>{initials}</Text>
    </View>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const { c } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <T v="title" weight="700" role="header">{title}</T>
      {action && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={10}>
          <T v="small" weight="600" color={c.mintInk}>{action}</T>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ProgressBar({ value, color, label }: { value: number; color?: string; label: string }) {
  const { c } = useTheme();
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: pct }} style={[styles.track, { backgroundColor: c.surfaceMuted }]}>
      <View style={{ width: `${pct}%`, height: 8, borderRadius: 4, backgroundColor: color ?? c.mint }} />
    </View>
  );
}

export function ToggleRow({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  const { c } = useTheme();
  return (
    <View style={[styles.row, { borderBottomColor: c.border }]}>
      <View style={{ flex: 1 }}>
        <T>{label}</T>
        {hint ? <T v="caption" color={c.textMuted} style={{ marginTop: 2 }}>{hint}</T> : null}
      </View>
      <Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: c.mint, false: c.border }} thumbColor="#fff" />
    </View>
  );
}

export function LinkRow({ label, value, onPress, icon, tint }: { label: string; value?: string; onPress?: () => void; icon?: IconName; tint?: string }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress} style={({ pressed }) => [styles.row, { borderBottomColor: c.border }, pressed && { opacity: 0.7 }]}>
      {icon ? (
        <View style={[styles.rowIcon, { backgroundColor: c.surfaceMuted }]}>
          <Icon name={icon} size={18} color={tint ?? c.text} />
        </View>
      ) : null}
      <T style={{ flex: 1 }}>{label}</T>
      {value ? <T v="small" color={c.textMuted}>{value}</T> : null}
      {onPress ? <Icon name="chevron" size={18} color={c.textMuted} /> : null}
    </Pressable>
  );
}

export function Group({ title, children }: { title: string; children: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <T v="caption" weight="700" color={c.textMuted} style={{ marginLeft: 4, letterSpacing: 0.7, textTransform: 'uppercase' }} role="header">{title}</T>
      <View style={[styles.group, { backgroundColor: c.surface }]}>{children}</View>
    </View>
  );
}

export function SampleTag() {
  const { c } = useTheme();
  const { t } = useSettings();
  return (
    <View style={[styles.sample, { backgroundColor: c.surfaceMuted }]}>
      <T v="caption" weight="600" color={c.textMuted}>{t('common.sample')}</T>
    </View>
  );
}

export function Banner({ text, tone = 'info', actionLabel, onAction }: { text: string; tone?: 'info' | 'error' | 'warning'; actionLabel?: string; onAction?: () => void }) {
  const { c } = useTheme();
  const bg = tone === 'error' ? c.dangerSoft : tone === 'warning' ? '#FFF7E6' : c.mintSoft;
  const fg = tone === 'error' ? c.danger : tone === 'warning' ? c.warning : c.mintInk;
  return (
    <View accessibilityRole="alert" style={[styles.banner, { backgroundColor: bg }]}>
      <Icon name={tone === 'info' ? 'shield' : 'alert'} size={18} color={fg} />
      <T v="small" color={fg} style={{ flex: 1 }}>{text}</T>
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={10}>
          <T v="small" weight="700" color={fg}>{actionLabel}</T>
        </Pressable>
      ) : null}
    </View>
  );
}

export function StatTile({ value, label, dark, style }: { value: string; label: string; dark?: boolean; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={[styles.stat, { backgroundColor: dark ? c.ink : c.surface }, style]}>
      <T v="heading" weight="800" color={dark ? '#92F5DD' : c.text}>{value}</T>
      <T v="caption" weight="600" color={dark ? c.onInk : c.textMuted}>{label}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, shadowOpacity: 1, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  button: { minHeight: TOUCH + 4, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 20, borderWidth: 1.5 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 38, paddingHorizontal: 14, borderRadius: radius.pill, justifyContent: 'center' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  rowIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  group: { borderRadius: radius.lg, paddingHorizontal: 16 },
  sample: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: radius.md },
  stat: { flex: 1, padding: 14, borderRadius: 20, gap: 2 },
});
