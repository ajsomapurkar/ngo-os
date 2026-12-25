/* eslint-disable @typescript-eslint/no-require-imports */
import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const insets = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }: { children: unknown }) => children,
    SafeAreaView: ({ children }: { children: unknown }) => children,
    useSafeAreaInsets: () => insets,
    useSafeAreaFrame: () => ({ x: 0, y: 0, width: 390, height: 844 }),
    SafeAreaInsetsContext: React.createContext(insets),
  };
});

jest.mock('react-native-maps', () => {
  const React = require('react');
  const { View } = require('react-native');
  const MapView = React.forwardRef((props: Record<string, unknown>, ref: unknown) => {
    React.useImperativeHandle(ref, () => ({ animateToRegion: jest.fn() }));
    return React.createElement(View, { testID: 'map-view', ...props });
  });
  const Marker = (props: Record<string, unknown>) => React.createElement(View, { testID: 'map-marker', ...props });
  return { __esModule: true, default: MapView, Marker };
});

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), navigate: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
  useSegments: jest.fn(() => []),
  useFocusEffect: jest.fn(),
}));

// A small fake player: play/pause flip `playing` and fire the same event the real one does.
jest.mock('expo-video', () => {
  const React = require('react');
  const { View } = require('react-native');
  function makePlayer() {
    const listeners: Record<string, Array<(e: unknown) => void>> = {};
    const emit = (isPlaying: boolean) => (listeners.playingChange ?? []).forEach((l) => l({ isPlaying }));
    const player = {
      playing: false,
      muted: false,
      loop: false,
      play: jest.fn(() => { player.playing = true; emit(true); }),
      pause: jest.fn(() => { if (player.playing) { player.playing = false; emit(false); } }),
      addListener: (event: string, l: (e: unknown) => void) => {
        (listeners[event] ??= []).push(l);
        return { remove: () => { listeners[event] = (listeners[event] ?? []).filter((x) => x !== l); } };
      },
    };
    return player;
  }
  return {
    useVideoPlayer: (_source: unknown, setup?: (p: ReturnType<typeof makePlayer>) => void) => {
      const ref = React.useRef(null);
      if (!ref.current) { ref.current = makePlayer(); setup?.(ref.current); }
      return ref.current;
    },
    VideoView: ({ player: _p, ...props }: Record<string, unknown>) => React.createElement(View, { testID: 'video-view', ...props }),
  };
});

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(async () => ({ canceled: true, assets: null })),
  launchCameraAsync: jest.fn(async () => ({ canceled: true, assets: null })),
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
}));

jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  manipulateAsync: jest.fn(async (uri: string, actions: { resize?: { width: number; height: number } }[]) => ({
    uri: `${uri}.clean.jpg`,
    width: actions[0]?.resize?.width ?? 1200,
    height: actions[0]?.resize?.height ?? 900,
  })),
}));

jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { version: '0.1.0' } } }));
