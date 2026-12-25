import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Lang, translate, TKey } from '../lib/i18n';

export type Appearance = 'light' | 'dark' | 'system';
export type TextScale = 'default' | 'large';

export interface Settings {
  language: Lang;
  appearance: Appearance;
  textScale: TextScale;
  notifyWork: boolean;
  notifyCommunity: boolean;
  weeklyEmail: boolean;
  wifiOnlyDownloads: boolean;
  appLock: boolean;
  hideOnLockScreen: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'en',
  appearance: 'light',
  textScale: 'default',
  notifyWork: true,
  notifyCommunity: true,
  weeklyEmail: false,
  wifiOnlyDownloads: true,
  appLock: true,
  hideOnLockScreen: true,
};

export const SETTINGS_KEY = 'ngo-os.settings.v1';

/** Accepts only known keys with the right types, so a corrupted or old store can never crash the app. */
export function parseSettings(raw: string | null): Settings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    const out: Settings = { ...DEFAULT_SETTINGS };
    for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
      const v = data[key];
      if (typeof v === typeof DEFAULT_SETTINGS[key]) (out as unknown as Record<string, unknown>)[key] = v;
    }
    if (!['en', 'kn', 'hi'].includes(out.language)) out.language = 'en';
    if (!['light', 'dark', 'system'].includes(out.appearance)) out.appearance = 'light';
    if (!['default', 'large'].includes(out.textScale)) out.textScale = 'default';
    return out;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface SettingsCtx {
  settings: Settings;
  ready: boolean;
  update: (patch: Partial<Settings>) => void;
  t: (key: TKey, vars?: Record<string, string>) => string;
}

const Ctx = createContext<SettingsCtx | null>(null);

export function SettingsProvider({ children, initial }: { children: ReactNode; initial?: Settings }) {
  const [settings, setSettings] = useState<Settings>(initial ?? DEFAULT_SETTINGS);
  const [ready, setReady] = useState(Boolean(initial));

  useEffect(() => {
    if (initial) return;
    AsyncStorage.getItem(SETTINGS_KEY)
      .then((raw) => setSettings(parseSettings(raw)))
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, [initial]);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
  }, []);

  const value = useMemo<SettingsCtx>(
    () => ({ settings, ready, update, t: (key, vars) => translate(settings.language, key, vars) }),
    [settings, ready, update],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSettings(): SettingsCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
