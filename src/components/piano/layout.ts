/**
 * Piano key geometry, in units of one white-key width. Shared by the keyboard
 * and the note waterfalls so bars line up exactly with their keys.
 */

const WHITE = new Set([0, 2, 4, 5, 7, 9, 11]);
/** Real keyboards offset black keys slightly within each group (C#/D# and F#/G#/A#). */
const BLACK_NUDGE: Record<number, number> = { 1: -0.1, 3: 0.1, 6: -0.12, 8: 0, 10: 0.12 };
export const BLACK_WIDTH = 0.6;

export type KeyRect = { midi: number; black: boolean; x: number; w: number };

export const isBlack = (midi: number) => !WHITE.has(((midi % 12) + 12) % 12);

export function layoutKeys(low: number, high: number): { keys: KeyRect[]; whites: number } {
  const keys: KeyRect[] = [];
  let wi = 0;
  for (let m = low; m <= high; m++) {
    const pcl = ((m % 12) + 12) % 12;
    if (WHITE.has(pcl)) {
      keys.push({ midi: m, black: false, x: wi, w: 1 });
      wi++;
    } else {
      keys.push({ midi: m, black: true, x: wi - BLACK_WIDTH / 2 + BLACK_NUDGE[pcl], w: BLACK_WIDTH });
    }
  }
  return { keys, whites: wi };
}

/** Widen a set of notes to whole octaves (C to B), at least `minOctaves` wide. */
export function rangeFor(midis: number[], minOctaves = 2): { low: number; high: number } {
  const lo = Math.min(...midis);
  const hi = Math.max(...midis);
  const low = Math.floor(lo / 12) * 12;
  let high = Math.ceil((hi + 1) / 12) * 12 - 1;
  if (high - low + 1 < minOctaves * 12) high = low + minOctaves * 12 - 1;
  return { low, high };
}
