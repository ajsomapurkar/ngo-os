import { reloadAppAsync } from 'expo';
import { useSyncExternalStore } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export interface Crash {
  message: string;
  stack?: string;
}

let current: Crash | null = null;
const listeners = new Set<() => void>();

export function reportCrash(error: unknown) {
  const e = error instanceof Error ? error : new Error(String(error));
  current = { message: e.message || e.name || 'Unknown error', stack: e.stack };
  listeners.forEach((l) => l());
}

export function clearCrash() {
  current = null;
  listeners.forEach((l) => l());
}

export function useCrash(): Crash | null {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    () => current,
    () => current,
  );
}

type Handler = (error: unknown, isFatal?: boolean) => void;
interface ErrorUtilsLike { getGlobalHandler(): Handler; setGlobalHandler(h: Handler): void }

/**
 * In release builds an uncaught error closes the app with no message. This keeps it open and
 * shows the error instead, so a problem can be read and reported. Development keeps the red box.
 */
export function installCrashHandler(isDev: boolean = __DEV__) {
  const g = globalThis as { ErrorUtils?: ErrorUtilsLike; __ngoCrashHandler?: boolean };
  if (isDev || !g.ErrorUtils || g.__ngoCrashHandler) return;
  g.__ngoCrashHandler = true;
  const previous = g.ErrorUtils.getGlobalHandler();
  g.ErrorUtils.setGlobalHandler((error, isFatal) => {
    if (isFatal) reportCrash(error);
    else previous(error, isFatal);
  });
}

/** Plain styles only (no theme or providers), so it still renders when the rest of the app is broken. */
export function CrashScreen({ crash, onRetry }: { crash: Crash; onRetry?: () => void }) {
  const restart = () => {
    clearCrash();
    if (onRetry) onRetry();
    else reloadAppAsync('User restarted after an error').catch(() => undefined);
  };
  return (
    <View style={styles.fill} testID="crash-screen">
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title} accessibilityRole="header">Something went wrong</Text>
        <Text style={styles.lead}>The app hit an error and stopped this screen. Restart to try again. If it keeps happening, send a screenshot of this page to your NGO admin.</Text>
        <View style={styles.box}>
          <Text selectable style={styles.message}>{crash.message}</Text>
          {crash.stack ? <Text selectable style={styles.stack} numberOfLines={14}>{crash.stack}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" onPress={restart} style={styles.button}>
          <Text style={styles.buttonText}>Restart</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#F4F7F6' },
  body: { padding: 24, paddingTop: 72, gap: 16 },
  title: { fontSize: 26, fontWeight: '700', color: '#14112B' },
  lead: { fontSize: 15, lineHeight: 22, color: '#475569' },
  box: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, gap: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  message: { fontSize: 15, fontWeight: '700', color: '#B42318' },
  stack: { fontSize: 11, lineHeight: 16, color: '#64748B', fontFamily: 'monospace' },
  button: { minHeight: 52, borderRadius: 26, backgroundColor: '#12D8AE', alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 16, fontWeight: '700', color: '#062A22' },
});
