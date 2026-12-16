import { renderPlayback, encodeWav, SAMPLE_RATE } from '../audio/synth';
import { EXERCISES, exerciseById } from '../exercises/catalog';
import type { GenContext } from '../exercises/types';
import { pc } from '../music/theory';

const ctx = (overrides: Partial<GenContext> = {}): GenContext => ({
  instrument: 'piano',
  pickItem: (items) => items[Math.floor(Math.random() * items.length)],
  maskPitch: false,
  ...overrides,
});

describe('exercise catalogue', () => {
  it('has unique ids', () => {
    const ids = EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  // Generate many questions for every level of every exercise and check invariants.
  EXERCISES.forEach((ex) => {
    ex.levels.forEach((lvl, li) => {
      it(`${ex.id} level ${li + 1} (${lvl.name}) produces valid questions`, () => {
        for (let k = 0; k < 40; k++) {
          const q = ex.generate(li, ctx());
          const optionIds = q.options.map((o) => o.id);
          expect(new Set(optionIds).size).toBe(optionIds.length);
          expect(q.answer.length).toBeGreaterThan(0);
          q.answer.forEach((a) => expect(optionIds).toContain(a));
          if (q.mode === 'single') expect(q.answer).toHaveLength(1);
          expect(q.playback.events.length).toBeGreaterThan(0);
          q.playback.events.forEach((e) => {
            expect(e.midi).toBeGreaterThanOrEqual(21);
            expect(e.midi).toBeLessThanOrEqual(108);
            expect(e.dur).toBeGreaterThan(0);
          });
          expect(q.explanation.length).toBeGreaterThan(10);
          // the "hear" comparison works for every option
          q.options.forEach((o) => expect(q.hear?.(o.id)?.events.length ?? 1).toBeGreaterThan(0));
        }
      });
    });
  });
});

describe('answers match the sound', () => {
  it('pitch colours: the played note has the answer pitch class', () => {
    const ex = exerciseById('pitch-colors')!;
    for (let k = 0; k < 50; k++) {
      const q = ex.generate(5, ctx());
      expect(pc(q.playback.events[0].midi)).toBe(Number(q.answer[0]));
    }
  });

  it('intervals: the two notes are the answered distance apart', () => {
    const semis: Record<string, number> = { m2: 1, M2: 2, m3: 3, M3: 4, P4: 5, TT: 6, P5: 7, m6: 8, M6: 9, m7: 10, M7: 11, P8: 12 };
    for (const dir of ['up', 'down', 'harm']) {
      const ex = exerciseById(`intervals-${dir}`)!;
      for (let k = 0; k < 50; k++) {
        const q = ex.generate(4, ctx());
        const [a, b] = q.playback.events.map((e) => e.midi);
        expect(Math.abs(b - a)).toBe(semis[q.answer[0]]);
        if (dir === 'up') expect(b).toBeGreaterThan(a);
        if (dir === 'down') expect(b).toBeLessThan(a);
      }
    }
  });

  it('melodic dictation answer length matches the number of melody notes', () => {
    const ex = exerciseById('melodic-dictation')!;
    for (let lvl = 0; lvl < ex.levels.length; lvl++) {
      const q = ex.generate(lvl, ctx());
      expect(q.answer).toHaveLength(q.playback.events.length);
    }
  });

  it('progression dictation asks for chords 2–4 and never repeats a chord back-to-back', () => {
    const ex = exerciseById('progressions')!;
    for (let k = 0; k < 50; k++) {
      const q = ex.generate(3, ctx());
      expect(q.answer).toHaveLength(3);
      const all = [q.given![0].id, ...q.answer];
      for (let i = 1; i < all.length; i++) expect(all[i]).not.toBe(all[i - 1]);
    }
  });

  it('adaptive picker is honoured', () => {
    const ex = exerciseById('triads')!;
    for (let k = 0; k < 20; k++) {
      const q = ex.generate(1, ctx({ pickItem: () => 'dim' }));
      expect(q.answer).toEqual(['dim']);
    }
  });
});

describe('synth', () => {
  it('renders bounded audio of the right length and encodes a valid WAV', () => {
    const q = exerciseById('progressions')!.generate(1, ctx());
    const s = renderPlayback(q.playback);
    expect(s.length).toBeGreaterThan(SAMPLE_RATE * 3);
    let peak = 0;
    for (const x of s) peak = Math.max(peak, Math.abs(x));
    expect(peak).toBeGreaterThan(0.1);
    expect(peak).toBeLessThanOrEqual(1);
    const wav = encodeWav(s);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe('RIFF');
    expect(String.fromCharCode(...wav.slice(8, 12))).toBe('WAVE');
    expect(wav.length).toBe(44 + s.length * 2);
  });

  it('every instrument produces sound', () => {
    for (const instrument of ['piano', 'epiano', 'strings', 'sine'] as const) {
      const s = renderPlayback({ instrument, events: [{ midi: 69, start: 0, dur: 0.5 }] });
      expect(Math.max(...Array.from(s).map(Math.abs))).toBeGreaterThan(0.1);
    }
  });

  it('a 440 Hz sine renders at the right pitch (zero-crossing count)', () => {
    const s = renderPlayback({ instrument: 'sine', events: [{ midi: 69, start: 0, dur: 1 }] });
    let crossings = 0;
    const from = Math.floor(SAMPLE_RATE * 0.1);
    const to = Math.floor(SAMPLE_RATE * 0.6);
    for (let i = from + 1; i < to; i++) if (s[i - 1] < 0 && s[i] >= 0) crossings++;
    expect(crossings / 0.5).toBeGreaterThan(435);
    expect(crossings / 0.5).toBeLessThan(445);
  });
});
