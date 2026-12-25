import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ROLE_LABEL } from '../../lib/roles';
import { useAuth } from '../../state/auth';
import { useCommunity } from '../../state/community';
import { useTheme } from '../../theme/ThemeProvider';
import { Icon } from '../../ui/Icon';
import { Avatar, Card, Chips, IconButton, SampleTag, T } from '../../ui/kit';
import { Screen } from '../../ui/Screen';
import { initialsOf } from '../home/parts';

const HIGHLIGHTS = [
  { label: 'Health camp', bg: '#FFE58A' },
  { label: 'Volunteers', bg: '#BDE3FF' },
  { label: 'Poll result', bg: '#D9CCFF' },
];

const IMPACT = [
  { value: '640', label: 'Home visits this year' },
  { value: '210', label: 'Families supported' },
  { value: '91%', label: 'Follow-ups on time' },
];

export function ProfileScreen() {
  const { c } = useTheme();
  const { workspace, email } = useAuth();
  const { posts } = useCommunity();
  const [tab, setTab] = useState<'posts' | 'impact'>('posts');
  const org = workspace?.org_name ?? 'Your NGO';
  const mine = posts.filter((p) => p.author === org);

  return (
    <Screen tabBar testID="profile">
      <View style={styles.top}>
        <T v="title" weight="700" style={{ flex: 1 }} numberOfLines={1}>{org}</T>
        <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      </View>

      <View style={{ alignItems: 'center', gap: 6 }}>
        <View style={[styles.avatarRing, { borderColor: c.surface }]}>
          <Avatar initials={initialsOf(org)} bg="#14112B" fg="#92F5DD" size={96} label={`${org} logo`} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <T v="heading" weight="800">{org}</T>
          <View accessible accessibilityLabel="Verified NGO"><Icon name="shield" size={18} color={c.verified} strokeWidth={2.2} /></View>
        </View>
        <T v="small" color={c.textMuted}>{workspace ? ROLE_LABEL[workspace.role] : ''}{email ? ` · ${email}` : ''}</T>
      </View>

      <Card style={styles.stats}>
        {[['42', 'Posts'], ['1.2k', 'Followers'], ['5', 'Partners']].map(([v, l]) => (
          <View key={l} accessible accessibilityLabel={`${l}: ${v}`} style={{ flex: 1, alignItems: 'center' }}>
            <T v="heading" weight="800">{v}</T>
            <T v="small" color={c.textMuted}>{l}</T>
          </View>
        ))}
      </Card>
      <SampleTag />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {HIGHLIGHTS.map((h) => (
          <View key={h.label} accessible accessibilityLabel={`Highlight: ${h.label}`} style={[styles.highlight, { backgroundColor: h.bg }]}>
            <T v="caption" weight="700" color="#14112B">{h.label}</T>
          </View>
        ))}
      </ScrollView>

      <Chips label="Profile section" value={tab} onChange={setTab} options={[{ value: 'posts', label: 'Posts' }, { value: 'impact', label: 'Verified impact' }]} />

      {tab === 'posts' ? (
        mine.length ? mine.map((p) => (
          <Card key={p.id} style={{ padding: 16, gap: 8 }}>
            <T v="caption" color={c.textMuted}>{p.type} · {p.time}</T>
            <T>{p.text}</T>
          </Card>
        )) : (
          <Card style={{ padding: 16 }}><T color={c.textMuted}>Your NGO has not posted yet. Share an update from Community.</T></Card>
        )
      ) : (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {IMPACT.map((m) => (
            <Card key={m.label} style={{ flex: 1, padding: 12, gap: 4 }}>
              <T v="title" weight="800">{m.value}</T>
              <T v="caption" color={c.textMuted}>{m.label}</T>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarRing: { borderWidth: 5, borderRadius: 60 },
  stats: { flexDirection: 'row', paddingVertical: 14 },
  highlight: { width: 84, height: 110, borderRadius: 20, padding: 8, justifyContent: 'flex-end' },
});
