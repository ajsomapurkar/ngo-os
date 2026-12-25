import { ErrorBoundaryProps, router, useSegments } from 'expo-router';
import Stack from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/state/auth';
import { CommunityProvider } from '../src/state/community';
import { SettingsProvider } from '../src/state/settings';
import { ThemeProvider, useTheme } from '../src/theme/ThemeProvider';
import { CrashScreen, installCrashHandler, useCrash } from '../src/ui/CrashScreen';

installCrashHandler();

/** Expo Router shows this when a screen throws while drawing. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return <CrashScreen crash={{ message: error.message, stack: error.stack }} onRetry={retry} />;
}

/** Sends people to the right place for their sign-in state, whatever URL they opened. */
function Gate() {
  const { status } = useAuth();
  const { c, isDark } = useTheme();
  const segments = useSegments();

  useEffect(() => {
    const first = segments[0] as string | undefined;
    const inAuth = first === 'login' || first === 'workspace';
    if ((status === 'signedOut' || status === 'unconfigured') && first !== 'login') router.replace('/login');
    else if (status === 'needsWorkspace' && first !== 'workspace') router.replace('/workspace');
    else if (status === 'ready' && inAuth) router.replace('/');
  }, [status, segments]);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="media/[postId]" options={{ presentation: 'fullScreenModal', animation: 'fade', contentStyle: { backgroundColor: '#000' } }} />
      </Stack>
      {status === 'loading' ? (
        <View accessibilityLabel="Loading" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}>
          <ActivityIndicator size="large" color={c.mintInk} />
        </View>
      ) : null}
    </>
  );
}

export default function RootLayout() {
  const crash = useCrash();
  if (crash) return <CrashScreen crash={crash} />;
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <ThemeProvider>
          <AuthProvider>
            <CommunityProvider>
              <Gate />
            </CommunityProvider>
          </AuthProvider>
        </ThemeProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
