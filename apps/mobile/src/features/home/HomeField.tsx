import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SAMPLE_ROUTE } from '../../data/sample';
import { useCases } from '../../data/useCases';
import { useLayout } from '../../lib/responsive';
import { useAuth } from '../../state/auth';
import { useSettings } from '../../state/settings';
import { useTheme } from '../../theme/ThemeProvider';
import { Icon } from '../../ui/Icon';
import { Card, Chips, SampleTag, SectionHeader, T } from '../../ui/kit';
import { Screen, TAB_BAR_SPACE } from '../../ui/Screen';
import { CaseList, HomeHeader, nameFromEmail } from './parts';

type Filter = 'open' | 'in_progress' | 'closed';

export function HomeField() {
  const { c } = useTheme();
  const { t } = useSettings();
  const { email } = useAuth();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const { cases, loading, error, refresh, lastLoaded } = useCases();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('open');

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases.filter((cs) => cs.status === filter && (!q || cs.category.toLowerCase().includes(q) || cs.id.toLowerCase().startsWith(q)));
  }, [cases, query, filter]);

  const remaining = SAMPLE_ROUTE.filter((s) => !s.done);

  return (
    <View style={{ flex: 1 }}>
      <Screen tabBar refreshing={loading && !!cases.length} onRefresh={refresh} testID="home-field">
        <HomeHeader eyebrow={t('home.greeting', { name: nameFromEmail(email) })} title={t('home.field.title')} initials={nameFromEmail(email).slice(0, 2).toUpperCase()} avatarColor="#14112B" badge={2} />

        <View style={[styles.search, { backgroundColor: c.surface }]}>
          <Icon name="search" size={20} color={c.textMuted} />
          <TextInput
            accessibilityLabel="Search your cases"
            placeholder="Search case code or category…"
            placeholderTextColor={c.textMuted}
            value={query}
            onChangeText={setQuery}
            style={{ flex: 1, fontSize: 15, color: c.text, minHeight: 48 }}
          />
        </View>

        <Chips
          label="Case filter"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'open', label: `Open · ${cases.filter((x) => x.status === 'open').length}` },
            { value: 'in_progress', label: 'In progress' },
            { value: 'closed', label: 'Closed' },
          ]}
        />

        <SectionHeader title="Today’s route" action="Open map" onAction={() => router.navigate('/map')} />
        <SampleTag />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 4 }}>
          {remaining.map((s, i) => (
            <Card key={s.id} onPress={() => router.navigate('/map')} label={`Stop ${s.order}, ${s.title} at ${s.time}, ${s.distanceKm} kilometres`} style={[styles.stop, layout.size !== 'compact' && { width: 220 }]}>
              <View style={[styles.stopTop, { backgroundColor: i === 0 ? c.ink : '#E6F0FF' }]}>
                <View style={[styles.stopTime, { backgroundColor: i === 0 ? '#92F5DD' : '#fff' }]}>
                  <T v="caption" weight="700" color="#14112B">{i === 0 ? `Next · ${s.time}` : s.time}</T>
                </View>
                <T v="heading" weight="800" color={i === 0 ? '#92F5DD' : '#1E3A8A'}>Stop {s.order}</T>
              </View>
              <View style={{ paddingHorizontal: 4, paddingBottom: 4 }}>
                <T weight="700" numberOfLines={1}>{s.title}</T>
                <T v="caption" color={c.textMuted}>{s.caseCode} · {s.distanceKm} km</T>
              </View>
            </Card>
          ))}
        </ScrollView>

        <SectionHeader title={t('home.myCases')} />
        <CaseList cases={shown} loading={loading} error={error} onRetry={refresh} emptyText={query ? 'No cases match your search.' : 'Nothing here right now.'} />

        <Card style={styles.sync}>
          <View style={[styles.syncIcon, { backgroundColor: c.mintSoft }]}>
            <Icon name="sync" size={20} color={c.mintInk} />
          </View>
          <View style={{ flex: 1 }}>
            <T weight="700">{error ? 'Not synced' : 'Up to date'}</T>
            <T v="caption" color={c.textMuted}>{lastLoaded ? `Last loaded ${lastLoaded.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} · pull down to refresh` : 'Loading…'}</T>
          </View>
        </Card>
      </Screen>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('home.newIntake')}
        onPress={() => Alert.alert('New intake', 'The intake form ships in Sprint 6 with your first sector pack. Until then, add cases from the web portal.')}
        style={({ pressed }) => [styles.fab, { backgroundColor: c.mint, bottom: (layout.useRail ? 24 : TAB_BAR_SPACE) + insets.bottom, right: layout.gutter, opacity: pressed ? 0.85 : 1 }]}
      >
        <Icon name="plus" size={20} color="#14112B" strokeWidth={2.4} />
        <T weight="700" color="#14112B">{t('home.newIntake')}</T>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, borderRadius: 16 },
  stop: { width: 172, padding: 8, gap: 8 },
  stopTop: { height: 96, borderRadius: 16, padding: 10, justifyContent: 'space-between' },
  stopTime: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  sync: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  syncIcon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  fab: { position: 'absolute', height: 52, paddingHorizontal: 18, borderRadius: 26, flexDirection: 'row', alignItems: 'center', gap: 8, elevation: 6, shadowColor: '#12D8AE', shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 8 } },
});
