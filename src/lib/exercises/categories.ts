import type { CategoryId } from './types';

export type CategoryMeta = { id: CategoryId; title: string; blurb: string; color: string; gradient: [string, string]; icon: string };

export const CATEGORIES: CategoryMeta[] = [
  { id: 'pitch', title: 'Perfect Pitch', blurb: 'Hear notes as colours', color: '#F472B6', gradient: ['#F43F5E', '#A855F7'], icon: 'color-palette' },
  { id: 'intervals', title: 'Intervals', blurb: 'The distance between notes', color: '#A78BFA', gradient: ['#8B5CF6', '#6366F1'], icon: 'resize' },
  { id: 'chords', title: 'Chords', blurb: 'Qualities, sevenths, extensions', color: '#FB923C', gradient: ['#F97316', '#EC4899'], icon: 'layers' },
  { id: 'scales', title: 'Scales & Modes', blurb: 'Bright to dark', color: '#FBBF24', gradient: ['#F59E0B', '#EF4444'], icon: 'stats-chart' },
  { id: 'functional', title: 'Melody', blurb: 'Scale degrees & dictation', color: '#34D399', gradient: ['#10B981', '#06B6D4'], icon: 'musical-notes' },
  { id: 'harmony', title: 'Progressions', blurb: 'Harmonic vocabulary', color: '#60A5FA', gradient: ['#3B82F6', '#8B5CF6'], icon: 'git-network' },
];

export const categoryById = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!;
