import { vars } from 'nativewind';
import { useColorScheme } from 'react-native';

import { useSettings } from '@/lib/settings';

const dark = {
  bg: '#070B14',
  surface: '#111823',
  raised: '#1D2735',
  line: '#243042',
  content: '#F5F7FB',
  muted: '#8C98AB',
  accent: '#3B8FFF',
  'on-accent': '#06101F',
  positive: '#2EBD7F',
  negative: '#F16A6A',
};

const light: typeof dark = {
  bg: '#F3F5F9',
  surface: '#FFFFFF',
  raised: '#E9EDF4',
  line: '#DDE3EC',
  content: '#0F1724',
  muted: '#5E6B7E',
  accent: '#1F6FE5',
  'on-accent': '#FFFFFF',
  positive: '#13804F',
  negative: '#C73A3A',
};

const toChannels = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');

const toVars = (palette: typeof dark) =>
  vars(Object.fromEntries(Object.entries(palette).map(([k, v]) => [`--${k}`, toChannels(v)])));

const themes = {
  dark: { isDark: true, colors: dark, vars: toVars(dark) },
  light: { isDark: false, colors: light, vars: toVars(light) },
};

/** `vars` goes on a root view to drive Tailwind classes; `colors` is for props such as icon colours. */
export function useTheme() {
  const system = useColorScheme();
  const preference = useSettings((s) => s.theme);
  const scheme = preference === 'system' ? system : preference;
  return scheme === 'light' ? themes.light : themes.dark;
}
