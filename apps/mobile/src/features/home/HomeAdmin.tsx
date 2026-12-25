import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { SAMPLE_ADMIN } from '../../data/sample';
import { countByStatus, useCases } from '../../data/useCases';
import { useLayout } from '../../lib/responsive';
import { useAuth } from '../../state/auth';
import { useSettings } from '../../state/settings';
import { useTheme } from '../../theme/ThemeProvider';
import { Icon, IconName } from '../../ui/Icon';
import { Card, SampleTag, SectionHeader, StatTile, T } from '../../ui/kit';
import { Screen } from '../../ui/Screen';
import { HomeHeader } from './parts';

const ACTIONS: { label: string; icon: IconName; bg: string; fg: string; note: string }[] = [
  { label: 'Invite staff', icon: 'users', bg: '#12D8AE', fg: '#14112B', note: 'Invite staff from the Team page in the web portal for now. In-app invites arrive with the admin module.' },
  { label: 'Roles and access', icon: 'lock', bg: '#EDE9FE', fg: '#5B21B6', note: 'Change roles from the Team page in the web portal.' },
  { label: 'Forms and sector pack', icon: 'list', bg: '#E6F0FF', fg: '#1D4ED8', note: 'Sector pack setup arrives in Sprint 6.' },
  { label: 'Consent and retention', icon: 'shield', bg: '#FEF3C7', fg: '#92400E', note: 'Consent and retention settings arrive in Sprint 9.' },
];

export function HomeAdmin() {
  const { c } = useTheme();
  const { t } = useSettings();
  const { workspace } = useAuth();
  const { columns } = useLayout();
  const { cases, loading, refresh } = useCases();
  const counts = countByStatus(cases);
  const tileWidth = columns >= 3 ? '23.5%' : '48.5%';

  return (
    <Screen tabBar refreshing={loading && !!cases.length} onRefresh={refresh} testID="home-admin">
      <HomeHeader eyebrow={`${workspace?.org_name ?? 'Your NGO'} · NGO admin`} title={t('home.admin.title')} initials="AD" avatarColor="#14112B" badge={2} />

      <View style={styles.stats}>
        <StatTile value={String(SAMPLE_ADMIN.activeStaff)} label="Active staff*" />
        <StatTile value={String(SAMPLE_ADMIN.openInvites)} label="Invites open*" />
        <StatTile value={loading && !cases.length ? '–' : String(counts.open + counts.in_progress)} label="Open cases" />
      </View>
      <T v="caption" color={c.textMuted}>* Sample data until the admin module ships. Open cases are live.</T>

      <View style={styles.grid}>
        {ACTIONS.map((a) => (
          <Card key={a.label} onPress={() => Alert.alert(a.label, a.note)} label={a.label} style={[styles.tile, { width: tileWidth }]}>
            <View style={[styles.tileIcon, { backgroundColor: a.bg }]}><Icon name={a.icon} size={20} color={a.fg} strokeWidth={2.1} /></View>
            <T weight="700">{a.label}</T>
          </Card>
        ))}
      </View>

      <Card style={{ paddingHorizontal: 16, paddingVertical: 6 }}>
        <View style={{ paddingTop: 10, paddingBottom: 4, gap: 6 }}>
          <SectionHeader title="Needs your OK" />
          <SampleTag />
        </View>
        {SAMPLE_ADMIN.tasks.map((task, i) => (
          <View key={task.id} style={[styles.task, { borderBottomColor: c.border, borderBottomWidth: i === SAMPLE_ADMIN.tasks.length - 1 ? 0 : StyleSheet.hairlineWidth }]}>
            <View style={[styles.dot, { backgroundColor: task.tone === 'urgent' ? '#F97316' : task.tone === 'warning' ? c.amber : '#94A3B8' }]} />
            <T v="small" style={{ flex: 1 }}>{task.text}</T>
            {task.action ? (
              <Pressable accessibilityRole="button" onPress={() => Alert.alert(task.action ?? '', 'This action arrives with the admin module.')} hitSlop={10}>
                <T v="small" weight="700" color={c.mintInk}>{task.action}</T>
              </Pressable>
            ) : <T v="small" color={c.textMuted}>Audit</T>}
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' },
  tile: { padding: 14, gap: 10 },
  tileIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  task: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
