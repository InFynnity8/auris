/**
 * Light / dark theming. The palette follows the user's Appearance setting
 * ('system' by default, which tracks the OS). Components read colours through
 * hooks so React (and the React Compiler's memoisation) re-renders on a switch.
 */
import { StyleSheet, useColorScheme } from 'react-native';

import { Dark, Light, type Palette } from '../constants/theme';
import { useStore } from './store';

export type ThemePref = 'system' | 'light' | 'dark';

export function useScheme(): 'light' | 'dark' {
  const pref = useStore((s) => s.settings.theme);
  const system = useColorScheme();
  if (pref === 'system') return system === 'light' ? 'light' : 'dark';
  return pref;
}

export function useColors(): Palette {
  return useScheme() === 'light' ? Light : Dark;
}

/**
 * Like StyleSheet.create, but palette-aware. Both variants are built once at
 * module load; the returned hook just picks the active one (stable identity).
 */
type Styles = Parameters<typeof StyleSheet.create>[0];

export function makeStyles<S extends Styles>(fn: (c: Palette) => S & Styles): () => Readonly<S> {
  const sheets = { dark: StyleSheet.create(fn(Dark)), light: StyleSheet.create(fn(Light)) };
  return function useStyles() {
    return sheets[useScheme()];
  };
}
