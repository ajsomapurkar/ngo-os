/**
 * Runs the real app startup (root layout, real auth provider, real Supabase client) the way an
 * installed APK starts it: production config with no API address, and a fresh install.
 */
import { render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

const ENV = {
  EXPO_PUBLIC_SUPABASE_URL: 'https://nmdhmhylmdrwhjeissfv.supabase.co',
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_CZEv9DkHuw54Iio6mHrdBw_Gkm4lwmk',
};

jest.mock('expo-router/stack', () => {
  const { View } = require('react-native');
  const Stack = () => <View testID="stack" />;
  Stack.Screen = () => null;
  return { __esModule: true, default: Stack };
});

describe('app startup like an installed APK', () => {
  const saved = { ...process.env };
  beforeEach(() => {
    Object.assign(process.env, ENV);
    delete process.env.EXPO_PUBLIC_API_URL;
  });
  afterEach(() => { process.env = { ...saved }; });

  it('starts without throwing and sends a fresh install to sign-in', async () => {
    const RootLayout = require('../app/_layout').default;
    const errors: unknown[] = [];
    const spy = jest.spyOn(console, 'error').mockImplementation((...a) => { errors.push(a); });
    await render(<RootLayout />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login'));
    expect(screen.getByTestId('stack')).toBeTruthy();
    spy.mockRestore();
    expect(errors).toEqual([]);
  });

  it('builds the direct Supabase client, not the PC API client', () => {
    const { readConfig } = require('../src/lib/config');
    expect(readConfig().config).toMatchObject({ supabaseUrl: ENV.EXPO_PUBLIC_SUPABASE_URL, apiUrl: null });
    expect(require('../src/lib/supabase').getSupabase()).not.toBeNull();
  });
});

describe('crash screen', () => {
  const { CrashScreen, installCrashHandler, reportCrash, clearCrash } = require('../src/ui/CrashScreen');

  it('keeps a release build open and shows the error instead of closing', async () => {
    const original = jest.fn();
    let handler: (e: unknown, fatal?: boolean) => void = original;
    (globalThis as any).ErrorUtils = { getGlobalHandler: () => original, setGlobalHandler: (h: typeof handler) => { handler = h; } };
    delete (globalThis as any).__ngoCrashHandler;
    installCrashHandler(false);

    handler(new Error('minor'), false);
    expect(original).toHaveBeenCalledTimes(1);

    const RootLayout = require('../app/_layout').default;
    await render(<RootLayout />);
    const { act } = require('@testing-library/react-native');
    await act(async () => handler(new Error('Boom at startup'), true));
    expect(original).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('crash-screen')).toBeTruthy();
    expect(screen.getByText('Boom at startup')).toBeTruthy();
    await act(async () => clearCrash());
  });

  it('does not take over in development, where the red error box is more useful', () => {
    const set = jest.fn();
    (globalThis as any).ErrorUtils = { getGlobalHandler: jest.fn(), setGlobalHandler: set };
    delete (globalThis as any).__ngoCrashHandler;
    installCrashHandler(true);
    expect(set).not.toHaveBeenCalled();
  });

  it('restarts from the crash screen', async () => {
    const onRetry = jest.fn();
    reportCrash(new Error('x'));
    await render(<CrashScreen crash={{ message: 'x' }} onRetry={onRetry} />);
    const { fireEvent } = require('@testing-library/react-native');
    await fireEvent.press(screen.getByText('Restart'));
    expect(onRetry).toHaveBeenCalled();
  });
});
