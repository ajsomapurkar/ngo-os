import { createContext, ReactNode, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useSettings } from '../state/settings';
import { dark, light, Palette } from './tokens';

interface Theme {
  c: Palette;
  isDark: boolean;
  /** Multiplier for font sizes from the Text size setting. */
  scale: number;
}

const Ctx = createContext<Theme>({ c: light, isDark: false, scale: 1 });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const { settings } = useSettings();
  const value = useMemo<Theme>(() => {
    const isDark = settings.appearance === 'dark' || (settings.appearance === 'system' && system === 'dark');
    return { c: isDark ? dark : light, isDark, scale: settings.textScale === 'large' ? 1.15 : 1 };
  }, [settings.appearance, settings.textScale, system]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);
