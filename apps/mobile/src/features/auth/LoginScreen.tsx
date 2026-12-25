import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { readConfig } from '../../lib/config';
import { useAuth } from '../../state/auth';
import { useTheme } from '../../theme/ThemeProvider';
import { Banner, Button, Card, T } from '../../ui/kit';
import { Screen } from '../../ui/Screen';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateLogin(email: string, password: string): string | null {
  if (!EMAIL.test(email.trim())) return 'Enter a valid email address.';
  if (password.length < 6) return 'Enter your password (at least 6 characters).';
  return null;
}

export function LoginScreen() {
  const { c } = useTheme();
  const { status, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const problem = validateLogin(email, password);
    if (problem) return setError(problem);
    setError(null);
    setBusy(true);
    const err = await signIn(email, password);
    setBusy(false);
    if (err) setError(err);
  };

  if (status === 'unconfigured') {
    const { missing } = readConfig();
    return (
      <Screen>
        <Card style={{ padding: 20, gap: 10 }}>
          <T v="heading" weight="700" role="header">Finish app setup</T>
          <T color={c.textMuted}>Create apps/mobile/.env from .env.example and set:</T>
          {missing.map((m) => (
            <T key={m} weight="600" style={{ fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }) }}>{m}</T>
          ))}
          <T color={c.textMuted}>Then restart Expo with: npx expo start -c</T>
        </Card>
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <View style={styles.brandRow}>
          <View style={[styles.mark, { backgroundColor: c.ink }]}>
            <T v="heading" weight="800" color="#92F5DD">N</T>
          </View>
          <View>
            <T v="heading" weight="800">NGO OS</T>
            <T v="small" color={c.textMuted}>Casework and verified impact for NGOs</T>
          </View>
        </View>

        <Card style={styles.card}>
          <T v="heading" weight="700" role="header">Sign in</T>
          <View style={styles.field}>
            <T v="small" weight="600">Email</T>
            <TextInput
              testID="login-email"
              accessibilityLabel="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="username"
              placeholder="you@organization.org"
              placeholderTextColor={c.textMuted}
              style={[styles.input, { backgroundColor: c.surfaceMuted, color: c.text }]}
            />
          </View>
          <View style={styles.field}>
            <T v="small" weight="600">Password</T>
            <View style={[styles.input, styles.pwRow, { backgroundColor: c.surfaceMuted }]}>
              <TextInput
                testID="login-password"
                accessibilityLabel="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!show}
                autoComplete="current-password"
                textContentType="password"
                onSubmitEditing={submit}
                style={{ flex: 1, color: c.text, fontSize: 16 }}
              />
              <Pressable accessibilityRole="button" accessibilityLabel={show ? 'Hide password' : 'Show password'} onPress={() => setShow((s) => !s)} hitSlop={10}>
                <T v="small" weight="700" color={c.mintInk}>{show ? 'Hide' : 'Show'}</T>
              </Pressable>
            </View>
          </View>
          {error ? <Banner tone="error" text={error} /> : null}
          <Button testID="login-submit" label={busy ? 'Signing in…' : 'Sign in'} onPress={submit} loading={busy} />
          <T v="caption" color={c.textMuted} style={{ textAlign: 'center' }}>Forgot your password? Ask your NGO admin to reset it.</T>
        </Card>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 40 },
  mark: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  card: { padding: 22, gap: 16, width: '100%', maxWidth: 460, alignSelf: 'center' },
  field: { gap: 6 },
  input: { minHeight: 52, borderRadius: 14, paddingHorizontal: 14, fontSize: 16 },
  pwRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
