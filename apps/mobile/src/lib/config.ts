/**
 * Build-time public config (EXPO_PUBLIC_* values are inlined into the app bundle).
 * Never put secrets here: anything in the app can be read by its users.
 */
export interface AppConfig {
  supabaseUrl: string;
  supabaseKey: string;
  /**
   * Optional self-hosted API. Leave EXPO_PUBLIC_API_URL empty to read straight from Supabase
   * (what installed APKs use: works on any network, nothing to keep running).
   */
  apiUrl: string | null;
}

export function readConfig(env: Record<string, string | undefined> = {
  EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
}): { config: AppConfig | null; missing: string[] } {
  const missing = Object.entries(env)
    .filter(([k]) => k !== 'EXPO_PUBLIC_API_URL')
    .filter(([, v]) => !v || !v.trim())
    .map(([k]) => k);
  if (missing.length) return { config: null, missing };
  return {
    config: {
      supabaseUrl: env.EXPO_PUBLIC_SUPABASE_URL!.replace(/\/+$/, ''),
      supabaseKey: env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      apiUrl: env.EXPO_PUBLIC_API_URL?.trim() ? env.EXPO_PUBLIC_API_URL.trim().replace(/\/+$/, '') : null,
    },
    missing: [],
  };
}
