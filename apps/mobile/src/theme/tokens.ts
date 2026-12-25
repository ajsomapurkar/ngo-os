/** Design tokens from the final canvas (light mint) plus a matching dark palette. */
export interface Palette {
  bg: string;
  surface: string;
  surfaceMuted: string;
  ink: string;
  text: string;
  textMuted: string;
  border: string;
  mint: string;
  mintSoft: string;
  mintInk: string;
  headerTop: string;
  headerMid: string;
  mapBlue: string;
  amber: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  verified: string;
  onInk: string;
  shadow: string;
}

export const light: Palette = {
  bg: '#F6F8F7',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F4',
  ink: '#14112B',
  text: '#14112B',
  textMuted: '#64748B',
  border: '#E2E8F0',
  mint: '#12D8AE',
  mintSoft: '#ECFDF7',
  mintInk: '#0B7A62',
  headerTop: '#A8F7E3',
  headerMid: '#E6FCF6',
  mapBlue: '#3D7BF7',
  amber: '#F5A524',
  danger: '#C2410C',
  dangerSoft: '#FFE4DA',
  warning: '#B45309',
  verified: '#0E9F80',
  onInk: '#FFFFFF',
  shadow: 'rgba(20,17,43,0.08)',
};

export const dark: Palette = {
  bg: '#0B0B0F',
  surface: '#16161D',
  surfaceMuted: '#1E1E27',
  ink: '#F5F5F7',
  text: '#F5F5F7',
  textMuted: '#A3A3B2',
  border: '#26262F',
  mint: '#12D8AE',
  mintSoft: '#10302A',
  mintInk: '#6EE7C8',
  headerTop: '#123A33',
  headerMid: '#0F1A18',
  mapBlue: '#3D7BF7',
  amber: '#F5A524',
  danger: '#FF8A65',
  dangerSoft: '#3A1E16',
  warning: '#FFC86B',
  verified: '#6EE7A0',
  onInk: '#0B0B0F',
  shadow: 'rgba(0,0,0,0.4)',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
export const radius = { sm: 12, md: 16, lg: 22, xl: 28, pill: 999 } as const;
export const font = {
  caption: 12,
  small: 13,
  body: 15,
  title: 17,
  heading: 24,
  display: 32,
} as const;

/** Minimum touch target from the design system (Android 48dp, Apple 44pt). */
export const TOUCH = 48;
