import { Alert, StyleSheet, View } from 'react-native';
import { SAMPLE_PROGRAMS, SAMPLE_REACH } from '../../data/sample';
import { countByStatus, useCases } from '../../data/useCases';
import { useLayout } from '../../lib/responsive';
import { useAuth } from '../../state/auth';
import { useSettings } from '../../state/settings';
import { useTheme } from '../../theme/ThemeProvider';
import { Icon } from '../../ui/Icon';
import { Button, Card, ProgressBar, SampleTag, SectionHeader, StatTile, T } from '../../ui/kit';
import { Screen } from '../../ui/Screen';
import { HomeHeader, nameFromEmail } from './parts';

export function HomeManager() {
  const { c } = useTheme();
  const { t } = useSettings();
  const { email } = useAuth();
  const { columns } = useLayout();
  const { cases, loading, refresh } = useCases();
  const counts = countByStatus(cases);
  const max = Math.max(...SAMPLE_REACH.months);

  return (
    <Screen tabBar refreshing={loading && !!cases.length} onRefresh={refresh} testID="home-manager">
      <HomeHeader eyebrow={`Hi ${nameFromEmail(email)} · Program manager`} title={t('home.manager.title')} initials={nameFromEmail(email).slice(0, 2).toUpperCase()} avatarColor="#F5A524" />

      <View style={[styles.reach, { backgroundColor: c.ink }]}>
        <View style={{ flex: 1, gap: 4 }}>
          <T v="small" color="#B8C2D6">People reached · {SAMPLE_REACH.period}</T>
          <T v="display" weight="800" color="#fff">{SAMPLE_REACH.total.toLocaleString('en-IN')}</T>
          <View style={styles.delta}><T v="caption" weight="700" color="#14112B">+{SAMPLE_REACH.changePct}% vs last quarter</T></View>
          <T v="caption" color="#B8C2D6">Sample data</T>
        </View>
        <View accessible accessibilityLabel="Monthly reach, rising" style={styles.bars}>
          {SAMPLE_REACH.months.map((m, i) => (
            <View key={i} style={{ width: 16, height: (m / max) * 72, borderRadius: 5, backgroundColor: i === SAMPLE_REACH.months.length - 1 ? '#92F5DD' : 'rgba(146,245,221,0.35)' }} />
          ))}
        </View>
      </View>

      <View style={styles.stats}>
        <StatTile value={loading && !cases.length ? '–' : String(counts.open)} label="Open (live)" />
        <StatTile value={loading && !cases.length ? '–' : String(counts.in_progress)} label="In progress" />
        <StatTile value={loading && !cases.length ? '–' : String(counts.closed)} label="Closed" />
      </View>

      <SectionHeader title="Programs" />
      <SampleTag />
      <View style={styles.grid}>
        {SAMPLE_PROGRAMS.map((p) => {
          const behind = p.value < p.target;
          return (
            <Card key={p.id} style={[styles.program, { width: columns === 1 ? '100%' : columns === 2 ? '48.5%' : '32%' }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <T weight="700" style={{ flex: 1 }}>{p.name}</T>
                <T weight="700" color={behind ? c.warning : c.mintInk}>{p.value}% {p.metricLabel}</T>
              </View>
              <ProgressBar value={p.value} color={behind ? c.amber : c.mint} label={`${p.name}: ${p.value}% ${p.metricLabel}, target ${p.target}%`} />
              <T v="caption" color={c.textMuted}>{p.detail} · target {p.target}%{behind ? ' · behind target' : ''}</T>
            </Card>
          );
        })}
      </View>

      <Card style={styles.report}>
        <View style={[styles.reportIcon, { backgroundColor: c.mintSoft }]}><Icon name="doc" color={c.mintInk} /></View>
        <View style={{ flex: 1 }}>
          <T weight="700">Quarterly funder report</T>
          <T v="caption" color={c.textMuted}>Built from case records</T>
        </View>
        <Button label="Generate" onPress={() => Alert.alert('Funder report', 'Report generation arrives in Phase 2 with the Impact Ledger.')} style={{ minHeight: 44, paddingHorizontal: 14 }} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  reach: { borderRadius: 26, padding: 18, flexDirection: 'row', alignItems: 'flex-end', gap: 14 },
  delta: { alignSelf: 'flex-start', backgroundColor: '#92F5DD', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 72 },
  stats: { flexDirection: 'row', gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' },
  program: { padding: 14, gap: 8 },
  report: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  reportIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
