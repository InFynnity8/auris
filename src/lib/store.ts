/**
 * App state: settings, per-item statistics, level stars, XP history and streak.
 * A tiny external store (useSyncExternalStore) persisted to AsyncStorage.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import type { Instrument, Reverb } from './audio/synth';

export type ItemStat = { n: number; c: number; recent: string; ms: number };
export type Settings = {
  instrument: Instrument | 'mix';
  sessionLength: number;
  autoAdvance: boolean;
  haptics: boolean;
  maskPitch: boolean;
  dailyGoal: number;
  showNoteNames: boolean;
  reverb: Reverb;
  theme: 'system' | 'light' | 'dark';
  reminders: boolean;
  reminderHour: number;
  reminderMinute: number;
};

export type State = {
  version: 1;
  onboarded: boolean;
  settings: Settings;
  /** exerciseId → itemId → stat */
  items: Record<string, Record<string, ItemStat>>;
  /** exerciseId → "answer>chosen" → count */
  confusions: Record<string, Record<string, number>>;
  /** exerciseId → level index → best stars (0–3) */
  stars: Record<string, Record<number, number>>;
  /** exerciseId → last level used */
  lastLevel: Record<string, number>;
  /** YYYY-MM-DD → xp */
  xpByDay: Record<string, number>;
  totalXp: number;
  sessions: number;
  answered: number;
  correct: number;
};

export const DEFAULT_SETTINGS: Settings = {
  instrument: 'piano',
  sessionLength: 15,
  autoAdvance: false,
  haptics: true,
  maskPitch: true,
  dailyGoal: 100,
  showNoteNames: true,
  reverb: 'studio',
  theme: 'system',
  reminders: false,
  reminderHour: 19,
  reminderMinute: 0,
};

const initial = (): State => ({
  version: 1,
  onboarded: false,
  settings: { ...DEFAULT_SETTINGS },
  items: {},
  confusions: {},
  stars: {},
  lastLevel: {},
  xpByDay: {},
  totalXp: 0,
  sessions: 0,
  answered: 0,
  correct: 0,
});

const STORAGE_KEY = 'auris:state:v1';
let state: State = initial();
let hydrated = false;
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function emit() {
  listeners.forEach((l) => l());
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, 300);
}

export function setState(updater: (s: State) => State) {
  state = updater(state);
  emit();
}

export const getState = () => state;

export async function hydrate() {
  if (hydrated) return;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<State>;
      state = { ...initial(), ...parsed, settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) } };
    }
  } catch {
    // corrupted storage: start fresh rather than crash
  }
  hydrated = true;
  listeners.forEach((l) => l());
}

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => selector(state),
    () => selector(state),
  );
}

/* ------------------------------------------------------------------ */
/* Derived helpers                                                     */
/* ------------------------------------------------------------------ */

export const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function streakOf(xpByDay: Record<string, number>, now = new Date()): number {
  let streak = 0;
  const d = new Date(now);
  // today counts if practised; otherwise the streak may still be alive from yesterday
  if (!xpByDay[todayKey(d)]) d.setDate(d.getDate() - 1);
  while (xpByDay[todayKey(d)]) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export const accuracy = (s?: ItemStat) => (s && s.n > 0 ? s.c / s.n : 0);
export const recentAccuracy = (s?: ItemStat) => {
  if (!s || !s.recent.length) return 0;
  return [...s.recent].filter((ch) => ch === '1').length / s.recent.length;
};

/** Weighted random choice favouring weak and unseen items. */
export function adaptivePick(exerciseId: string, items: string[], last?: string): string {
  const stats = state.items[exerciseId] ?? {};
  const weights = items.map((it) => {
    const s = stats[it];
    if (!s || s.n < 3) return 2.5;
    return 1 + 4 * (1 - recentAccuracy(s));
  });
  const roll = () => {
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  };
  let choice = roll();
  if (choice === last && items.length > 1) choice = roll();
  return choice;
}

/* ------------------------------------------------------------------ */
/* Mutations                                                           */
/* ------------------------------------------------------------------ */

export function recordAnswer(exerciseId: string, item: string, correct: boolean, ms: number, chosen?: string) {
  setState((s) => {
    const ex = { ...(s.items[exerciseId] ?? {}) };
    const prev = ex[item] ?? { n: 0, c: 0, recent: '', ms: 0 };
    ex[item] = {
      n: prev.n + 1,
      c: prev.c + (correct ? 1 : 0),
      recent: (prev.recent + (correct ? '1' : '0')).slice(-10),
      ms: prev.n ? Math.round(prev.ms * 0.8 + ms * 0.2) : ms,
    };
    const confusions = { ...s.confusions };
    if (!correct && chosen && chosen !== item) {
      const k = `${item}>${chosen}`;
      confusions[exerciseId] = { ...(confusions[exerciseId] ?? {}), [k]: (confusions[exerciseId]?.[k] ?? 0) + 1 };
    }
    return { ...s, items: { ...s.items, [exerciseId]: ex }, confusions };
  });
}

export function finishSession(exerciseId: string, level: number, correct: number, total: number, xp: number) {
  const pct = total ? correct / total : 0;
  const stars = pct >= 0.95 ? 3 : pct >= 0.85 ? 2 : pct >= 0.7 ? 1 : 0;
  setState((s) => {
    const day = todayKey();
    const exStars = { ...(s.stars[exerciseId] ?? {}) };
    exStars[level] = Math.max(exStars[level] ?? 0, stars);
    return {
      ...s,
      stars: { ...s.stars, [exerciseId]: exStars },
      lastLevel: { ...s.lastLevel, [exerciseId]: level },
      xpByDay: { ...s.xpByDay, [day]: (s.xpByDay[day] ?? 0) + xp },
      totalXp: s.totalXp + xp,
      sessions: s.sessions + 1,
      answered: s.answered + total,
      correct: s.correct + correct,
    };
  });
  return stars;
}

/** Credit XP for an abandoned session (no stars, since the session wasn't completed). */
export function addPartialSession(correct: number, total: number, xp: number) {
  if (total === 0) return;
  setState((s) => {
    const day = todayKey();
    return {
      ...s,
      xpByDay: { ...s.xpByDay, [day]: (s.xpByDay[day] ?? 0) + xp },
      totalXp: s.totalXp + xp,
      answered: s.answered + total,
      correct: s.correct + correct,
    };
  });
}

export function updateSettings(patch: Partial<Settings>) {
  setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
}

export function completeOnboarding(patch?: Partial<Settings>) {
  setState((s) => ({ ...s, onboarded: true, settings: { ...s.settings, ...(patch ?? {}) } }));
}

export function resetProgress() {
  setState((s) => ({ ...initial(), onboarded: true, settings: s.settings }));
}

/** A level is unlocked if it is the first, or the previous level has at least one star. */
export function isLevelUnlocked(stars: State['stars'], exerciseId: string, level: number) {
  return level === 0 || (stars[exerciseId]?.[level - 1] ?? 0) >= 1;
}
