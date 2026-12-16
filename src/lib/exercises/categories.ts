import { Tones, type Tone, type ToneName } from '../../constants/theme';

import type { CategoryId } from './types';

export type CategoryMeta = Tone & { id: CategoryId; title: string; blurb: string; icon: string; tone: ToneName };

const make = (id: CategoryId, title: string, blurb: string, icon: string, tone: ToneName): CategoryMeta => ({ id, title, blurb, icon, tone, ...Tones[tone] });

export const CATEGORIES: CategoryMeta[] = [
  make('pitch', 'Perfect Pitch', 'Hear notes as colours', 'color-palette', 'orange'),
  make('intervals', 'Intervals', 'The distance between notes', 'resize', 'ivory'),
  make('chords', 'Chords', 'Qualities, sevenths, extensions', 'layers', 'ebony'),
  make('scales', 'Scales & Modes', 'Bright to dark', 'stats-chart', 'amber'),
  make('functional', 'Melody', 'Scale degrees & dictation', 'musical-notes', 'copper'),
  make('harmony', 'Progressions', 'Harmonic vocabulary', 'git-network', 'ember'),
];

export const categoryById = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!;
