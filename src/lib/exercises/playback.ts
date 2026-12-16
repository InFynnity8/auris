import type { Instrument, NoteEvent, Playback } from '../audio/synth';
import { NUMERALS, chordById, pc, randInt, voiceLead } from '../music/theory';

export const pb = (events: NoteEvent[], instrument: Instrument): Playback => ({ events, instrument });

export const single = (midi: number, instrument: Instrument, dur = 1.4): Playback => pb([{ midi, start: 0, dur }], instrument);

export const block = (notes: number[], instrument: Instrument, start = 0, dur = 1.6, vel = 0.62): NoteEvent[] =>
  notes.map((midi) => ({ midi, start, dur, vel }));

export const arpeggio = (notes: number[], start = 0, step = 0.32, dur = 0.5): NoteEvent[] =>
  notes.map((midi, i) => ({ midi, start: start + i * step, dur }));

export const endOf = (events: NoteEvent[]) => events.reduce((m, e) => Math.max(m, e.start + e.dur), 0);

export const shift = (events: NoteEvent[], by: number): NoteEvent[] => events.map((e) => ({ ...e, start: e.start + by }));

/** Concatenate two playbacks with a gap. */
export function concat(a: Playback, b: Playback, gap = 0.6): Playback {
  const off = endOf(a.events) + gap;
  return { instrument: b.instrument ?? a.instrument, events: [...a.events, ...shift(b.events, off)] };
}

/** Voice-led chords for a list of roman numerals in a key, with a bass note under each. */
export function progressionEvents(tonic: number, numerals: string[], chordDur = 0.95, start = 0): NoteEvent[] {
  const out: NoteEvent[] = [];
  let prev: number[] | null = null;
  numerals.forEach((n, i) => {
    const def = NUMERALS[n];
    const rootPc = pc(tonic + def.root);
    const intervals = chordById(def.quality).intervals;
    const upper = voiceLead(prev, rootPc, intervals);
    prev = upper;
    const bass = 36 + ((rootPc - 0 + 12) % 12); // C2..B2
    const t = start + i * chordDur;
    out.push({ midi: bass < 40 ? bass + 12 : bass, start: t, dur: chordDur * 0.98, vel: 0.7 });
    upper.forEach((m) => out.push({ midi: m, start: t, dur: chordDur * 0.98, vel: 0.5 }));
  });
  return out;
}

/** I–IV–V–I cadence that establishes a major key. */
export function cadence(tonic: number, instrument: Instrument, chordDur = 0.6): Playback {
  return pb(progressionEvents(tonic, ['I', 'IV', 'V', 'I'], chordDur), instrument);
}

/**
 * Ear "palette cleanser" for absolute-pitch drills: a quick, quiet scatter of
 * random pitches so the previous answer can't be used as a relative reference.
 */
export function masker(instrument: Instrument): Playback {
  const events: NoteEvent[] = [];
  for (let i = 0; i < 6; i++) events.push({ midi: randInt(40, 92), start: i * 0.07, dur: 0.12, vel: 0.35 });
  return pb(events, instrument);
}
