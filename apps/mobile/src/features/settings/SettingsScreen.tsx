import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';
import { LANG_LABEL, Lang } from '../../lib/i18n';
import { ROLE_LABEL } from '../../lib/roles';
import { useAuth } from '../../state/auth';
import { Appearance, useSettings } from '../../state/settings';
import { useTheme } from '../../theme/ThemeProvider';
import { Avatar, Button, Card, Chips, Group, IconButton, LinkRow, T, ToggleRow } from '../../ui/kit';
import { Screen } from '../../ui/Screen';
import { initialsOf, nameFromEmail } from '../home/parts';

export function SettingsScreen() {
  const { c } = useTheme();
  const { settings, update, t } = useSettings();
  const { email, workspace, workspaces, signOut, reloadWorkspaces } = useAuth();
  const [syncing, setSyncing] = useState(false);
  const [syncedAt, setSyncedAt] = useState<Date | null>(null);

  const syncNow = async () => {
    setSyncing(true);
    await reloadWorkspaces();
    setSyncedAt(new Date());
    setSyncing(false);
  };

  const confirmSignOut = () =>
    Alert.alert('Sign out?', 'You will need your email and password to sign in again.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => signOut() },
    ]);

  return (
    <Screen testID="settings">
      <View style={styles.header}>
        <IconButton icon="back" label="Back" onPress={() => router.back()} />
        <T v="heading" weight="700" role="header">{t('settings.title')}</T>
      </View>

      <Card style={styles.account}>
        <Avatar initials={initialsOf(nameFromEmail(email))} bg="#14112B" fg="#92F5DD" size={56} />
        <View style={{ flex: 1 }}>
          <T v="title" weight="700">{nameFromEmail(email)}</T>
          <T v="small" color={c.textMuted}>{workspace ? ROLE_LABEL[workspace.role] : ''}{email ? ` · ${email}` : ''}</T>
        </View>
      </Card>

      <Group title="Workspace">
        <LinkRow icon="home" label="Organization" value={workspace?.org_name} />
        <LinkRow icon="users" label="Switch workspace" value={workspaces.length > 1 ? `${workspaces.length - 1} more` : 'Only one'} onPress={workspaces.length > 1 ? () => router.push('/workspace') : undefined} />
      </Group>

      <Group title="Preferences">
        <View style={styles.block}>
          <T>Language</T>
          <Chips<Lang> label="Language" value={settings.language} onChange={(v) => update({ language: v })} options={(Object.keys(LANG_LABEL) as Lang[]).map((l) => ({ value: l, label: LANG_LABEL[l] }))} />
        </View>
        <View style={styles.block}>
          <T>Appearance</T>
          <Chips<Appearance> label="Appearance" value={settings.appearance} onChange={(v) => update({ appearance: v })} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'System' }]} />
        </View>
        <ToggleRow label="Larger text" hint="Makes text bigger across the app" value={settings.textScale === 'large'} onChange={(v) => update({ textScale: v ? 'large' : 'default' })} />
      </Group>

      <Group title="Notifications">
        <ToggleRow label="Work alerts" hint="New cases, overdue follow-ups" value={settings.notifyWork} onChange={(v) => update({ notifyWork: v })} />
        <ToggleRow label="Community activity" hint="Comments, follows, grant matches" value={settings.notifyCommunity} onChange={(v) => update({ notifyCommunity: v })} />
        <ToggleRow label="Weekly email summary" hint="Sent on Mondays" value={settings.weeklyEmail} onChange={(v) => update({ weeklyEmail: v })} />
      </Group>

      <Group title="Offline and sync">
        <ToggleRow label="Download updates on Wi-Fi only" hint="Saves mobile data" value={settings.wifiOnlyDownloads} onChange={(v) => update({ wifiOnlyDownloads: v })} />
        <View style={[styles.syncRow, { borderBottomColor: c.border }]}>
          <View style={{ flex: 1 }}>
            <T>{syncedAt ? `Synced at ${syncedAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}` : 'Sync your workspace'}</T>
            <T v="caption" color={c.textMuted}>Refreshes your access and workspaces</T>
          </View>
          <Button label="Sync now" onPress={syncNow} loading={syncing} style={{ minHeight: 40, paddingHorizontal: 14 }} />
        </View>
      </Group>

      <Group title="Security and privacy">
        <ToggleRow label="App lock" hint="Ask for your phone PIN or fingerprint to open" value={settings.appLock} onChange={(v) => update({ appLock: v })} />
        <ToggleRow label="Hide case details on lock screen" hint="Notifications show codes only" value={settings.hideOnLockScreen} onChange={(v) => update({ hideOnLockScreen: v })} />
        <LinkRow label="Download my data" onPress={() => Alert.alert('Download my data', 'Ask your NGO admin: data requests are handled by your organization under India’s DPDP rules.')} />
        <LinkRow label="Privacy notice" onPress={() => Alert.alert('Privacy notice', 'Your NGO’s privacy notice will appear here once published.')} />
      </Group>

      <Group title="Help">
        <LinkRow label="Help and support" onPress={() => Linking.openURL('mailto:support@example.org?subject=NGO%20OS%20help')} />
        <LinkRow label="App version" value={Constants.expoConfig?.version ?? '0.1.0'} />
      </Group>

      <Button label={t('settings.signOut')} kind="danger" onPress={confirmSignOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  account: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  block: { gap: 10, paddingVertical: 14 },
  syncRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64 },
});
