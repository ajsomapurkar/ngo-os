import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SAMPLE_ACTIVITY } from '../../data/sample';
import { useTheme } from '../../theme/ThemeProvider';
import { Icon } from '../../ui/Icon';
import { Chips, Group, IconButton, SampleTag, T } from '../../ui/kit';
import { Screen } from '../../ui/Screen';

type Filter = 'all' | 'work' | 'community';

export function ActivityScreen() {
  const { c } = useTheme();
  const [filter, setFilter] = useState<Filter>('all');
  const items = SAMPLE_ACTIVITY.filter((a) => filter === 'all' || a.kind === filter);
  const groups = (['Today', 'This week'] as const).map((g) => ({ g, list: items.filter((i) => i.group === g) })).filter((x) => x.list.length);

  return (
    <Screen testID="activity">
      <View style={styles.header}>
        <IconButton icon="back" label="Back" onPress={() => router.back()} />
        <T v="heading" weight="700" role="header" style={{ flex: 1 }}>Activity</T>
        <SampleTag />
      </View>
      <Chips label="Filter" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'work', label: 'Work' }, { value: 'community', label: 'Community' }]} />
      {groups.map(({ g, list }) => (
        <Group key={g} title={g}>
          {list.map((a, i) => (
            <View key={a.id} style={[styles.item, { borderBottomColor: c.border, borderBottomWidth: i === list.length - 1 ? 0 : StyleSheet.hairlineWidth }]}>
              <View style={[styles.icon, { backgroundColor: a.kind === 'work' ? c.mint : c.mintSoft }]}>
                <Icon name={a.kind === 'work' ? 'check' : 'community'} size={18} color={a.kind === 'work' ? '#14112B' : c.mintInk} strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1 }}>
                <T weight="600">{a.title}</T>
                {a.detail ? <T v="caption" color={c.textMuted}>{a.detail}</T> : null}
              </View>
              <T v="caption" color={c.textMuted}>{a.when}</T>
            </View>
          ))}
        </Group>
      ))}
      {!groups.length ? <T color={c.textMuted}>Nothing new.</T> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  icon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
