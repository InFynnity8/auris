import { PITCH_COLORS, pitchColor } from '../music/colors';
import {
  CHORDS,
  INTERVALS,
  NUMERALS,
  SCALES,
  buildChord,
  describeInterval,
  midiToFreq,
  noteName,
  pc,
  resolutionPath,
  voiceLead,
} from '../music/theory';

describe('pitch basics', () => {
  it('maps A4 to 440 Hz and middle C to C4', () => {
    expect(midiToFreq(69)).toBeCloseTo(440);
    expect(midiToFreq(60)).toBeCloseTo(261.63, 1);
    expect(noteName(60)).toBe('C4');
    expect(noteName(70)).toBe('B♭4');
  });

  it('normalises pitch classes for negative numbers', () => {
    expect(pc(-1)).toBe(11);
    expect(pc(13)).toBe(1);
  });
});

describe('intervals', () => {
  it('covers every semitone from 1 to 12 exactly once', () => {
    expect(INTERVALS.map((i) => i.semitones)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
});

describe('chords', () => {
  it('builds major triad inversions', () => {
    expect(buildChord(60, [0, 4, 7])).toEqual([60, 64, 67]);
    expect(buildChord(60, [0, 4, 7], 1)).toEqual([64, 67, 72]);
    expect(buildChord(60, [0, 4, 7], 2)).toEqual([67, 72, 76]);
  });

  it('has unique ids and starts on the root', () => {
    const ids = CHORDS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    CHORDS.forEach((c) => expect(c.intervals[0]).toBe(0));
  });

  it('every roman numeral points to a defined chord quality', () => {
    Object.values(NUMERALS).forEach((n) => expect(CHORDS.find((c) => c.id === n.quality)).toBeDefined());
  });

  it('voice leading keeps chords in range and moves smoothly', () => {
    const c = voiceLead(null, 0, [0, 4, 7]);
    const f = voiceLead(c, 5, [0, 4, 7]);
    expect(f.map(pc).sort()).toEqual([0, 5, 9].sort());
    const movement = f.reduce((s, n) => s + Math.min(...c.map((p) => Math.abs(p - n))), 0);
    expect(movement).toBeLessThanOrEqual(3); // C→F: two common-ish voices, small steps
  });
});

describe('scales', () => {
  it('the seven modes are rotations of the major scale ordered by brightness', () => {
    const modes = SCALES.filter((s) => s.brightness);
    expect(modes).toHaveLength(7);
    const sorted = [...modes].sort((a, b) => b.brightness! - a.brightness!);
    expect(sorted[0].id).toBe('lydian');
    expect(sorted[6].id).toBe('locrian');
    // each brighter mode raises exactly one note relative to the next darker one
    for (let i = 0; i < 6; i++) {
      const diff = sorted[i].steps.reduce((s, x, k) => s + (x - sorted[i + 1].steps[k]), 0);
      expect(diff).toBe(1);
    }
  });
});

describe('resolution paths', () => {
  it('resolves lower degrees down and upper degrees up to the tonic', () => {
    expect(resolutionPath(4)).toEqual([4, 2, 0]); // 3 → 2 → 1
    expect(resolutionPath(11)).toEqual([11, 12]); // 7 → 8
    expect(resolutionPath(7)).toEqual([7, 9, 11, 12]); // 5 → 6 → 7 → 8
    expect(resolutionPath(6)).toEqual([6, 7, 9, 11, 12]); // #4 → 5 → … → 8
    expect(resolutionPath(3)).toEqual([3, 2, 0]); // b3 → 2 → 1
  });
});

describe('pitch colours', () => {
  it('gives twelve distinct colours, with semitone neighbours far apart on the wheel', () => {
    expect(new Set(PITCH_COLORS.map((p) => p.color)).size).toBe(12);
    const hue = (s: string) => Number(/hsl\((\d+)/.exec(s)![1]);
    for (let p = 0; p < 12; p++) {
      const d = Math.abs(hue(pitchColor(p).color) - hue(pitchColor(p + 1).color));
      expect(Math.min(d, 360 - d)).toBeGreaterThanOrEqual(150);
    }
  });
});

describe('describeInterval', () => {
  it.each([
    [60, 64, 'up a Major 3rd'],
    [64, 60, 'down a Major 3rd'],
    [60, 66, 'up a Tritone'],
    [60, 72, 'up an Octave'],
    [60, 79, 'up an Octave + Perfect 5th'],
    [72, 46, 'down 2 octaves + a Major 2nd'],
    [48, 72, 'up 2 octaves'],
    [60, 60, 'the same note'],
  ])('%i → %i is "%s"', (a, b, text) => {
    expect(describeInterval(a, b)).toBe(text);
  });
});
