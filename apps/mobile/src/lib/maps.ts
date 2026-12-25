import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Google Maps on Android needs an API key in the built app, or opening a map crashes it.
 * Expo Go ships its own key; an APK has one only if GOOGLE_MAPS_ANDROID_KEY was set at build time
 * (see app.config.js). iOS uses Apple Maps and needs no key.
 */
export function mapsAvailable(
  os: string = Platform.OS,
  env: { executionEnvironment?: string; hasGoogleMapsKey?: unknown } = {
    executionEnvironment: Constants.executionEnvironment,
    hasGoogleMapsKey: (Constants.expoConfig?.extra as { hasGoogleMapsKey?: unknown } | undefined)?.hasGoogleMapsKey,
  },
): boolean {
  if (os !== 'android') return true;
  if (env.executionEnvironment === 'storeClient') return true; // Expo Go
  return env.hasGoogleMapsKey === true;
}
