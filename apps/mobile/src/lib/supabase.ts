import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';
import { readConfig } from './config';

let client: SupabaseClient | null = null;

/** Returns null when the app is not configured, so screens can show setup help instead of crashing. */
export function getSupabase(): SupabaseClient | null {
  if (client) return client;
  const { config } = readConfig();
  if (!config) return null;
  client = createClient(config.supabaseUrl, config.supabaseKey, {
    auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });
  // Refresh tokens only while the app is in the foreground (Supabase's guidance for React Native).
  AppState.addEventListener('change', (state) => {
    if (state === 'active') client?.auth.startAutoRefresh();
    else client?.auth.stopAutoRefresh();
  });
  return client;
}
