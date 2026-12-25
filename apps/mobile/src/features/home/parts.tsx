import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { CaseRow } from '../../lib/api';
import { useLayout } from '../../lib/responsive';
import { useTheme } from '../../theme/ThemeProvider';
import { Avatar, Banner, Card, IconButton, T } from '../../ui/kit';

export function nameFromEmail(email: string | null): string {
  if (!email) return 'there';
  const local = email.split('@')[0] ?? '';
  const first = local.split(/[._-]/)[0] ?? local;
  return first ? first.charAt(0).toUpperCase() + first.slice(1) : 'there';
}

export function initialsOf(text: string): string {
  const parts = text.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase();
}

export function HomeHeader({ eyebrow, title, initials, avatarColor, badge }: { eyebrow: string; title: string; initials: string; avatarColor: string; badge?: number }) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        <T v="small" style={{ opacity: 0.75 }}>{eyebrow}</T>
        <T v="heading" weight="700" role="header" style={{ marginTop: 2 }}>{title}</T>
      </View>
      <IconButton icon="bell" label="Activity" badge={badge} onPress={() => router.push('/activity')} />
      <Pressable accessibilityRole="button" accessibilityLabel="Your profile" onPress={() => router.navigate('/profile')}>
        <Avatar initials={initials} bg={avatarColor} fg={avatarColor === '#14112B' ? '#92F5DD' : '#14112B'} />
      </Pressable>
    </View>
  );
}

const STATUS: Record<CaseRow['status'], { label: string; fg: string; bg: string }> = {
  open: { label: 'Open', fg: '#B45309', bg: '#FEF3C7' },
  in_progress: { label: 'In progress', fg: '#1D4ED8', bg: '#E6F0FF' },
  closed: { label: 'Closed', fg: '#475569', bg: '#F1F5F4' },
};

export function caseCode(id: string) {
  return id.slice(0, 8).toUpperCase();
}

export function formatDate(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/** Live cases from the API, laid out in 1–3 columns depending on screen width. */
export function CaseList({ cases, loading, error, onRetry, emptyText }: { cases: CaseRow[]; loading: boolean; error: string | null; onRetry: () => void; emptyText: string }) {
  const { c } = useTheme();
  const { columns } = useLayout();
  if (error) return <Banner tone="error" text={error} actionLabel="Try again" onAction={onRetry} />;
  if (loading && !cases.length) {
    return (
      <View style={styles.grid}>
        {[0, 1].map((i) => (
          <View key={i} style={[styles.skeleton, { backgroundColor: c.surfaceMuted, width: columns > 1 ? '48.5%' : '100%' }]} />
        ))}
      </View>
    );
  }
  if (!cases.length) return <Card style={{ padding: 16 }}><T color={c.textMuted}>{emptyText}</T></Card>;
  return (
    <View style={styles.grid} testID="case-list">
      {cases.map((cs) => {
        const s = STATUS[cs.status];
        return (
          <Card
            key={cs.id}
            label={`Case ${caseCode(cs.id)}, ${cs.category}, ${s.label}`}
            style={[styles.caseCard, { width: columns === 1 ? '100%' : columns === 2 ? '48.5%' : '32%' }]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <T weight="700" numberOfLines={1}>{cs.category}</T>
              <T v="caption" color={c.textMuted}>{caseCode(cs.id)} · opened {formatDate(cs.created_at)}</T>
            </View>
            <View style={[styles.status, { backgroundColor: s.bg }]}>
              <T v="caption" weight="700" color={s.fg}>{s.label}</T>
            </View>
          </Card>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' },
  caseCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  status: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  skeleton: { height: 64, borderRadius: 22 },
});
