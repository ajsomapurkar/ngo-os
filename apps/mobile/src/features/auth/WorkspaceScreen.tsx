import { useState } from 'react';
import { View } from 'react-native';
import { ROLE_LABEL } from '../../lib/roles';
import { useAuth } from '../../state/auth';
import { useTheme } from '../../theme/ThemeProvider';
import { Banner, Button, Card, T } from '../../ui/kit';
import { Screen } from '../../ui/Screen';

export function WorkspaceScreen() {
  const { c } = useTheme();
  const { workspaces, workspace, selectWorkspace, signOut, error, reloadWorkspaces, email } = useAuth();
  const [busy, setBusy] = useState(false);

  const retry = async () => {
    setBusy(true);
    await reloadWorkspaces();
    setBusy(false);
  };

  return (
    <Screen>
      <View style={{ marginTop: 24, gap: 4 }}>
        <T v="heading" weight="700" role="header">{workspaces.length ? 'Choose a workspace' : 'No workspace yet'}</T>
        {email ? <T color={c.textMuted}>Signed in as {email}</T> : null}
      </View>

      {error ? <Banner tone="error" text={error} actionLabel="Try again" onAction={retry} /> : null}

      {workspaces.map((w) => (
        <Card key={w.org_id} onPress={() => selectWorkspace(w)} label={`${w.org_name}, ${ROLE_LABEL[w.role]}`} style={{ padding: 18, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <T weight="700">{w.org_name}</T>
            <T v="small" color={c.textMuted}>{ROLE_LABEL[w.role]}</T>
          </View>
          {workspace?.org_id === w.org_id ? <T v="small" weight="700" color={c.mintInk}>Current</T> : null}
        </Card>
      ))}

      {!workspaces.length && !error ? (
        <Card style={{ padding: 18 }}>
          <T color={c.textMuted}>Your account works, but no NGO has added you yet. Ask your NGO admin to invite this email, then try again.</T>
        </Card>
      ) : null}

      <View style={{ gap: 10 }}>
        {!workspaces.length ? <Button label="Try again" onPress={retry} loading={busy} /> : null}
        <Button label="Sign out" kind="secondary" onPress={signOut} />
      </View>
    </Screen>
  );
}
