import { EXERCISES, exerciseById } from './exercises/catalog';
import type { ExerciseDef } from './exercises/types';
import { accuracy, isLevelUnlocked, recentAccuracy, type State } from './store';

/** Highest unlocked level index for an exercise. */
export function highestUnlocked(stars: State['stars'], ex: ExerciseDef) {
  let lvl = 0;
  for (let i = 0; i < ex.levels.length; i++) if (isLevelUnlocked(stars, ex.id, i)) lvl = i;
  return lvl;
}

export function exerciseProgress(stars: State['stars'], ex: ExerciseDef) {
  const s = stars[ex.id] ?? {};
  const earned = Object.values(s).reduce((a, b) => a + b, 0);
  const total = ex.levels.length * 3;
  const cleared = Object.values(s).filter((v) => v >= 1).length;
  return { earned, total, cleared, pct: earned / total };
}

/** Default level to open: last played if unlocked, otherwise the highest unlocked. */
export function defaultLevel(state: Pick<State, 'stars' | 'lastLevel'>, ex: ExerciseDef) {
  const last = state.lastLevel[ex.id];
  const hi = highestUnlocked(state.stars, ex);
  if (last != null && last <= hi) {
    // move forward automatically once the last level is mastered
    const stars = state.stars[ex.id]?.[last] ?? 0;
    return stars >= 2 && last < hi ? hi : last;
  }
  return hi;
}

const STARTERS = ['intervals-up', 'triads', 'pitch-colors', 'scale-degrees', 'progressions'];

/** A smart "next session" recommendation for the Today screen. */
export function recommend(state: State): { ex: ExerciseDef; level: number; reason: string } {
  // 1) a played exercise with weak recent accuracy
  let weakest: { ex: ExerciseDef; acc: number } | null = null;
  for (const ex of EXERCISES) {
    const items = state.items[ex.id];
    if (!items) continue;
    const stats = Object.values(items).filter((s) => s.n >= 3);
    if (!stats.length) continue;
    const acc = stats.reduce((a, s) => a + recentAccuracy(s), 0) / stats.length;
    if (acc < 0.75 && (!weakest || acc < weakest.acc)) weakest = { ex, acc };
  }
  if (weakest) return { ex: weakest.ex, level: defaultLevel(state, weakest.ex), reason: `Your recent accuracy here is ${Math.round(weakest.acc * 100)}%: let's lift it.` };

  // 2) a starter not yet tried
  for (const id of STARTERS) {
    const ex = exerciseById(id)!;
    if (!state.stars[id]) return { ex, level: 0, reason: 'A core skill you haven’t started yet.' };
  }

  // 3) least-progressed exercise
  const sorted = [...EXERCISES].sort((a, b) => exerciseProgress(state.stars, a).pct - exerciseProgress(state.stars, b).pct);
  const ex = sorted[0];
  return { ex, level: defaultLevel(state, ex), reason: 'Your least-developed skill. Balance builds musicianship.' };
}

export type WeakSpot = { exerciseId: string; item: string; label: string; acc: number; n: number };

export function weakSpots(state: State, limit = 5): WeakSpot[] {
  const out: WeakSpot[] = [];
  for (const ex of EXERCISES) {
    const items = state.items[ex.id] ?? {};
    for (const [item, s] of Object.entries(items)) {
      if (s.n < 3) continue;
      out.push({ exerciseId: ex.id, item, label: ex.itemLabel(item), acc: accuracy(s), n: s.n });
    }
  }
  return out.sort((a, b) => a.acc - b.acc).filter((w) => w.acc < 0.9).slice(0, limit);
}

export function topConfusions(state: State, limit = 4) {
  const out: { exerciseId: string; a: string; b: string; count: number; label: string }[] = [];
  for (const [exId, map] of Object.entries(state.confusions)) {
    const ex = exerciseById(exId);
    if (!ex) continue;
    for (const [k, count] of Object.entries(map)) {
      const [a, b] = k.split('>');
      out.push({ exerciseId: exId, a, b, count, label: `${ex.itemLabel(a)} ↔ ${ex.itemLabel(b)}` });
    }
  }
  return out.sort((x, y) => y.count - x.count).slice(0, limit);
}

/** The "note of the day" for absolute-pitch anchoring. Same for everyone on a given date. */
export function noteOfTheDay(d = new Date()) {
  const start = new Date(d.getFullYear(), 0, 0);
  const day = Math.floor((d.getTime() - start.getTime()) / 86400000);
  return (day * 7) % 12; // walk the circle of fifths day by day
}
