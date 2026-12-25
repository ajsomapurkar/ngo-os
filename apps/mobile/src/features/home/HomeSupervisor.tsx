import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { SAMPLE_TEAM, SAMPLE_TRIAGE } from '../../data/sample';
import { countByStatus, useCases } from '../../data/useCases';
import { useLayout } from '../../lib/responsive';
import { useAuth } from '../../state/auth';
import { useSettings } from '../../state/settings';
import { useTheme } from '../../theme/ThemeProvider';
import { Card, ProgressBar, SampleTag, SectionHeader, StatTile, T } from '../../ui/kit';
import { Screen } from '../../ui/Screen';
import { CaseList, HomeHeader, nameFromEmail } from './parts';

export function HomeSupervisor() {
  const { c } = useTheme();
  const { t } = useSettings();
  const { email } = useAuth();
  const { size } = useLayout();
  const { cases, loading, error, refresh } = useCases();
  const counts = countByStatus(cases);
  const wide = size !== 'compact';

  const triage = (
    <View style={{ gap: 10, flex: 1 }}>
      <SectionHeader title="Triage queue" />
      <SampleTag />
      {SAMPLE_TRIAGE.map((item) => (
        <Card key={item.id} style={styles.row}>
          <View style={[styles.bar, { backgroundColor: item.severity === 'urgent' ? '#F97316' : c.amber }]} />
          <View style={{ flex: 1 }}>
            <T weight="700">{item.title}</T>
            <T v="caption" color={c.textMuted}>{item.caseCode} · {item.worker}</T>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.action} ${item.caseCode}`}
            onPress={() => Alert.alert(item.action, `${item.action} for ${item.caseCode} arrives with the triage module in Sprint 8.`)}
            style={[styles.action, { backgroundColor: item.action === 'Review' ? c.surfaceMuted : c.mint }]}
          >
            <T v="caption" weight="700" color="#14112B">{item.action}</T>
          </Pressable>
        </Card>
      ))}
    </View>
  );

  const team = (
    <Card style={{ padding: 16, gap: 12, flex: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T v="title" weight="700" role="header">Team load</T>
        <SampleTag />
      </View>
      {SAMPLE_TEAM.map((m) => (
        <View key={m.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <T v="small" style={{ width: 76 }}>{m.name}</T>
          <View style={{ flex: 1 }}>
            <ProgressBar value={(m.done / m.planned) * 100} color={m.done === m.planned ? c.ink : c.mint} label={`${m.name}: ${m.done} of ${m.planned} visits`} />
          </View>
          <T v="small" color={c.textMuted} style={{ width: 32, textAlign: 'right' }}>{m.done}/{m.planned}</T>
        </View>
      ))}
    </Card>
  );

  return (
    <Screen tabBar refreshing={loading && !!cases.length} onRefresh={refresh} testID="home-supervisor">
      <HomeHeader eyebrow={`Hi ${nameFromEmail(email)} · Supervisor`} title={t('home.supervisor.title')} initials={nameFromEmail(email).slice(0, 2).toUpperCase()} avatarColor="#B9A7FF" badge={4} />
      <View style={styles.stats}>
        <StatTile dark value={String(SAMPLE_TRIAGE.length)} label="Need triage" />
        <StatTile value={loading && !cases.length ? '–' : String(counts.open + counts.in_progress)} label="Open cases" />
        <StatTile value={loading && !cases.length ? '–' : String(counts.closed)} label="Closed" />
      </View>
      {wide ? <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>{triage}{team}</View> : <>{triage}{team}</>}
      <SectionHeader title="All team cases" />
      <CaseList cases={cases} loading={loading} error={error} onRetry={refresh} emptyText="No cases in this workspace yet." />
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  bar: { width: 6, height: 42, borderRadius: 3 },
  action: { minHeight: 36, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center' },
});
