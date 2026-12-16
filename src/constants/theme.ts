/**
 * Auris design tokens: a piano-inspired theme. Ebony black and ivory white,
 * lit by a single warm orange accent (like brass, or a key under stage light).
 */

import { Platform } from 'react-native';

export type Palette = {
  scheme: 'light' | 'dark';
  bg: string;
  bgRaised: string;
  surface: string;
  surface2: string;
  surface3: string;
  border: string;
  borderStrong: string;
  text: string;
  textDim: string;
  textMute: string;
  /** Fixed key colours: always ivory / always ebony, whatever the scheme. */
  ivory: string;
  ebony: string;
  accent: string;
  accent2: string;
  accentDeep: string;
  accentSoft: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  gold: string;
};

/** Dark: the ebony keys. */
export const Dark: Palette = {
  scheme: 'dark',
  bg: '#0A0A0A',
  bgRaised: '#101010',
  surface: '#151515',
  surface2: '#1D1D1D',
  surface3: '#292929',
  border: 'rgba(246,241,231,0.08)',
  borderStrong: 'rgba(246,241,231,0.16)',
  text: '#F6F1E7',
  textDim: '#BDB6A9',
  textMute: '#7A746B',
  ivory: '#F6F1E7',
  ebony: '#0A0A0A',
  accent: '#FF8A1F',
  accent2: '#FFB547',
  accentDeep: '#E0640B',
  accentSoft: 'rgba(255,138,31,0.14)',
  success: '#4ADE80',
  successSoft: 'rgba(74,222,128,0.13)',
  danger: '#F87171',
  dangerSoft: 'rgba(248,113,113,0.14)',
  warning: '#FBBF24',
  gold: '#FFC857',
};

/** Light: the ivory keys. Accent and status hues are deepened to hold contrast on paper. */
export const Light: Palette = {
  scheme: 'light',
  bg: '#F7F3EA',
  bgRaised: '#FBF8F2',
  surface: '#FFFFFF',
  surface2: '#F0EADE',
  surface3: '#E3DACA',
  border: 'rgba(20,18,16,0.09)',
  borderStrong: 'rgba(20,18,16,0.18)',
  text: '#141210',
  textDim: '#57504A',
  textMute: '#8A8276',
  ivory: '#F6F1E7',
  ebony: '#0A0A0A',
  accent: '#E06A00',
  accent2: '#F59E0B',
  accentDeep: '#B85307',
  accentSoft: 'rgba(224,106,0,0.12)',
  success: '#15803D',
  successSoft: 'rgba(21,128,61,0.11)',
  danger: '#DC2626',
  dangerSoft: 'rgba(220,38,38,0.10)',
  warning: '#B45309',
  gold: '#C98A00',
};

/** Primary brand gradient (orange). Text on it uses ebony ink. */
export const BrandGradient: [string, string] = ['#FFA040', '#FF7A00'];

/**
 * Surface "tones" for hero cards and icon tiles. Each tone carries the ink
 * colours that stay readable on it, so text never sits on a low-contrast fill.
 */
export type Tone = { gradient: [string, string]; ink: string; inkDim: string; color: string };
export const Tones = {
  orange: { gradient: ['#FFA040', '#F26A0A'], ink: '#0A0A0A', inkDim: 'rgba(10,10,10,0.72)', color: '#FF8A1F' },
  amber: { gradient: ['#FFD27A', '#F5A524'], ink: '#0A0A0A', inkDim: 'rgba(10,10,10,0.72)', color: '#FFB547' },
  ivory: { gradient: ['#FBF8F1', '#E3DACA'], ink: '#0A0A0A', inkDim: 'rgba(10,10,10,0.66)', color: '#E9E1D2' },
  ember: { gradient: ['#FF8A5B', '#D9480F'], ink: '#0A0A0A', inkDim: 'rgba(10,10,10,0.72)', color: '#FF7A45' },
  copper: { gradient: ['#E9B48A', '#B8733A'], ink: '#0A0A0A', inkDim: 'rgba(10,10,10,0.72)', color: '#D99A66' },
  ebony: { gradient: ['#2E2E2E', '#121212'], ink: '#F6F1E7', inkDim: 'rgba(246,241,231,0.72)', color: '#9A948A' },
} satisfies Record<string, Tone>;
export type ToneName = keyof typeof Tones;

export const Radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Font = {
  display: 'SpaceGrotesk_700Bold',
  displayMedium: 'SpaceGrotesk_600SemiBold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
} as const;

export const MaxContentWidth = 760;
