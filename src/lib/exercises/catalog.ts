import type { Instrument } from '../audio/synth';
import { pitchColor } from '../music/colors';
import {
  DEGREES,
  INTERVALS,
  KEY_NAMES,
  NUMERALS,
  SCALES,
  buildChord,
  chordById,
  degreeById,
  intervalById,
  numeralLabel,
  pc,
  pick,
  randInt,
  resolutionPath,
  scaleById,
} from '../music/theory';
import { arpeggio, block, cadence, concat, masker, pb, progressionEvents, single } from './playback';
import type { ExerciseDef, GenContext, Option, Question } from './types';

let qCounter = 0;
const qkey = (id: string) => `${id}-${Date.now()}-${qCounter++}`;

/* ================================================================== */
/* PERFECT PITCH                                                       */
/* ================================================================== */

const PC_NAME = (p: number) => pitchColor(p).name;

const pitchColors: ExerciseDef = {
  id: 'pitch-colors',
  title: 'Pitch Colors',
  subtitle: 'Name notes with no reference: absolute pitch',
  category: 'pitch',
  icon: 'color-palette',
  guide: 'perfect-pitch',
  levels: [
    { name: 'First two colours', desc: 'C and F♯: as different as two notes can be', items: ['0', '6'] },
    { name: 'Primary triad', desc: 'C, E and G', items: ['0', '4', '7'] },
    { name: 'Five colours', desc: 'C, D, E, G, A: the pentatonic palette', items: ['0', '2', '4', '7', '9'] },
    { name: 'All white keys', desc: 'Seven natural notes across octaves', items: ['0', '2', '4', '5', '7', '9', '11'] },
    { name: 'First black keys', desc: 'Adds F♯ and B♭', items: ['0', '2', '4', '5', '6', '7', '9', '10', '11'] },
    { name: 'All twelve', desc: 'The full chromatic spectrum', items: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'] },
  ],
  itemLabel: (i) => PC_NAME(Number(i)),
  generate(level, ctx) {
    const items = this.levels[level].items;
    const target = Number(ctx.pickItem(items));
    const octave = level < 3 ? 4 : randInt(3, 5);
    const midi = 12 * (octave + 1) + target;
    const c = pitchColor(target);
    const options: Option[] = items.map((i) => ({ id: i, label: PC_NAME(Number(i)), color: pitchColor(Number(i)).color }));
    return {
      key: qkey(this.id),
      prompt: 'Which note is this?',
      context: ctx.maskPitch ? masker(ctx.instrument) : undefined,
      contextLabel: 'Ear reset',
      playback: single(midi, ctx.instrument, 1.6),
      options,
      mode: 'single',
      answer: [String(target)],
      explanation: `${c.name}: ${c.character}. Picture ${c.imagery.toLowerCase()}.`,
      hear: (id) => single(12 * (octave + 1) + Number(id), ctx.instrument, 1.4),
    };
  },
};

const CHORD_COLOR_SET: { id: string; root: number; q: 'maj' | 'min' }[] = [
  { id: 'C', root: 0, q: 'maj' },
  { id: 'F', root: 5, q: 'maj' },
  { id: 'G', root: 7, q: 'maj' },
  { id: 'Am', root: 9, q: 'min' },
  { id: 'Dm', root: 2, q: 'min' },
  { id: 'Em', root: 4, q: 'min' },
  { id: 'D', root: 2, q: 'maj' },
  { id: 'E', root: 4, q: 'maj' },
  { id: 'A', root: 9, q: 'maj' },
  { id: 'B♭', root: 10, q: 'maj' },
  { id: 'E♭', root: 3, q: 'maj' },
  { id: 'A♭', root: 8, q: 'maj' },
];
const chordColorById = (id: string) => CHORD_COLOR_SET.find((c) => c.id === id)!;
const chordColorRoot = (root: number) => (root <= 5 ? 60 + root : 48 + root);

const chordColors: ExerciseDef = {
  id: 'chord-colors',
  title: 'Chord Colors',
  subtitle: 'Eguchi-style: recognise chords by their absolute colour',
  category: 'pitch',
  icon: 'flag',
  guide: 'perfect-pitch',
  levels: [
    { name: 'Two flags', desc: 'C major and F major', items: ['C', 'F'] },
    { name: 'Three flags', desc: 'C, F and G major', items: ['C', 'F', 'G'] },
    { name: 'First minor', desc: 'Adds A minor', items: ['C', 'F', 'G', 'Am'] },
    { name: 'Six flags', desc: 'Adds D minor and E minor', items: ['C', 'F', 'G', 'Am', 'Dm', 'Em'] },
    { name: 'Nine flags', desc: 'Adds D, E and A major', items: ['C', 'F', 'G', 'Am', 'Dm', 'Em', 'D', 'E', 'A'] },
    { name: 'Twelve flags', desc: 'Adds B♭, E♭ and A♭ major', items: CHORD_COLOR_SET.map((c) => c.id) },
  ],
  itemLabel: (i) => i,
  generate(level, ctx) {
    const items = this.levels[level].items;
    const id = ctx.pickItem(items);
    const def = chordColorById(id);
    const notes = (cid: string) => {
      const d = chordColorById(cid);
      return buildChord(chordColorRoot(d.root), chordById(d.q).intervals);
    };
    return {
      key: qkey(this.id),
      prompt: 'Which chord colour is this?',
      context: ctx.maskPitch ? masker(ctx.instrument) : undefined,
      contextLabel: 'Ear reset',
      playback: pb(block(notes(id), ctx.instrument, 0, 1.8), ctx.instrument),
      options: items.map((i) => ({
        id: i,
        label: i,
        sub: chordColorById(i).q === 'maj' ? 'major' : 'minor',
        color: pitchColor(chordColorById(i).root).color,
      })),
      mode: 'single',
      answer: [id],
      explanation: `${id} ${def.q === 'maj' ? 'major' : 'minor'}, built on ${pitchColor(def.root).name}: ${pitchColor(def.root).character.toLowerCase()}. Every chord here is always played at exactly this pitch, so its colour is fixed.`,
      hear: (oid) => pb(block(notes(oid), ctx.instrument, 0, 1.6), ctx.instrument),
    };
  },
};

/* ================================================================== */
/* INTERVALS                                                           */
/* ================================================================== */

const INTERVAL_LEVELS = [
  { name: 'Foundations', desc: 'Major 3rd, perfect 5th, octave', items: ['M3', 'P5', 'P8'] },
  { name: 'Steps & skips', desc: 'Adds major 2nd and perfect 4th', items: ['M2', 'M3', 'P4', 'P5', 'P8'] },
  { name: 'Minor colours', desc: 'Adds minor 3rd and major 6th', items: ['M2', 'm3', 'M3', 'P4', 'P5', 'M6', 'P8'] },
  { name: 'Tension', desc: 'Adds minor 2nd, minor 6th, minor 7th', items: ['m2', 'M2', 'm3', 'M3', 'P4', 'P5', 'm6', 'M6', 'm7', 'P8'] },
  { name: 'All intervals', desc: 'Every interval in the octave', items: INTERVALS.map((i) => i.id) },
];

function makeIntervalExercise(dir: 'up' | 'down' | 'harm'): ExerciseDef {
  const titles = { up: 'Intervals: Ascending', down: 'Intervals: Descending', harm: 'Intervals: Harmonic' };
  const subs = {
    up: 'Two notes, low to high',
    down: 'Two notes, high to low',
    harm: 'Two notes played together',
  };
  const icons = { up: 'trending-up', down: 'trending-down', harm: 'git-commit' };
  const render = (root: number, semis: number, inst: Instrument) => {
    if (dir === 'harm') return pb(block([root, root + semis], inst, 0, 1.6, 0.7), inst);
    if (dir === 'up') return pb([{ midi: root, start: 0, dur: 0.75 }, { midi: root + semis, start: 0.8, dur: 1.1 }], inst);
    return pb([{ midi: root + semis, start: 0, dur: 0.75 }, { midi: root, start: 0.8, dur: 1.1 }], inst);
  };
  return {
    id: `intervals-${dir}`,
    title: titles[dir],
    subtitle: subs[dir],
    category: 'intervals',
    icon: icons[dir],
    guide: 'intervals',
    levels: INTERVAL_LEVELS,
    itemLabel: (i) => intervalById(i).name,
    generate(level, ctx) {
      const items = this.levels[level].items;
      const id = ctx.pickItem(items);
      const iv = intervalById(id);
      const root = randInt(50, 70);
      const ref = dir === 'down' ? iv.down : iv.up;
      return {
        key: qkey(this.id),
        prompt: 'Name the interval',
        playback: render(root, iv.semitones, ctx.instrument),
        reference: single(dir === 'down' ? root + iv.semitones : root, ctx.instrument, 1),
        referenceLabel: 'First note',
        options: items.map((i) => ({ id: i, label: intervalById(i).short, sub: intervalById(i).name })),
        mode: 'single',
        answer: [id],
        explanation: `${iv.name}: ${iv.semitones} semitone${iv.semitones > 1 ? 's' : ''}. ${iv.character}.${ref ? ` Think “${ref}”.` : ''}`,
        hear: (oid) => render(root, intervalById(oid).semitones, ctx.instrument),
      };
    },
  };
}

/* ================================================================== */
/* CHORDS                                                              */
/* ================================================================== */

function makeChordQualityExercise(
  id: string,
  title: string,
  subtitle: string,
  icon: string,
  levels: { name: string; desc: string; items: string[] }[],
  opts: { arpeggiateLevels?: number[]; invert?: number[] } = {},
): ExerciseDef {
  return {
    id,
    title,
    subtitle,
    category: 'chords',
    icon,
    guide: 'chords',
    levels,
    itemLabel: (i) => chordById(i).name,
    generate(level, ctx) {
      const items = this.levels[level].items;
      const q = ctx.pickItem(items);
      const def = chordById(q);
      const root = randInt(48, 60);
      const inv = opts.invert?.includes(level) ? randInt(0, Math.min(2, def.intervals.length - 1)) : 0;
      const arp = opts.arpeggiateLevels?.includes(level);
      const render = (cid: string) => {
        const notes = buildChord(root, chordById(cid).intervals, inv);
        const events = arp ? [...arpeggio(notes, 0, 0.28, 0.45), ...block(notes, ctx.instrument, notes.length * 0.28 + 0.15, 1.6)] : block(notes, ctx.instrument, 0, 1.8);
        return pb(events, ctx.instrument);
      };
      return {
        key: qkey(this.id),
        prompt: 'What quality is this chord?',
        playback: render(q),
        reference: single(root, ctx.instrument, 1),
        referenceLabel: 'Root',
        options: items.map((i) => ({ id: i, label: chordById(i).symbol || 'maj', sub: chordById(i).name })),
        mode: 'single',
        answer: [q],
        explanation: `${def.name} (${KEY_NAMES[pc(root)]}${def.symbol}). ${def.character}.`,
        hear: (oid) => render(oid),
      };
    },
  };
}

const triads = makeChordQualityExercise(
  'triads',
  'Triads',
  'Major, minor, diminished, augmented, suspended',
  'triangle',
  [
    { name: 'Major vs minor', desc: 'The most important distinction in harmony', items: ['maj', 'min'] },
    { name: 'Four triads', desc: 'Adds diminished and augmented', items: ['maj', 'min', 'dim', 'aug'] },
    { name: 'Suspensions', desc: 'Adds sus2 and sus4', items: ['maj', 'min', 'dim', 'aug', 'sus2', 'sus4'] },
    { name: 'Inverted', desc: 'All triads, in any inversion', items: ['maj', 'min', 'dim', 'aug', 'sus2', 'sus4'] },
  ],
  { arpeggiateLevels: [0], invert: [3] },
);

const sevenths = makeChordQualityExercise(
  'sevenths',
  'Seventh Chords',
  'The language of jazz, soul and gospel',
  'layers',
  [
    { name: 'Big three', desc: 'maj7, dominant 7, minor 7', items: ['maj7', 'dom7', 'min7'] },
    { name: 'Diminished family', desc: 'Adds half-diminished and diminished 7', items: ['maj7', 'dom7', 'min7', 'm7b5', 'dim7'] },
    { name: 'Colour sevenths', desc: 'Adds m(maj7), 7sus4, 7♯5', items: ['maj7', 'dom7', 'min7', 'm7b5', 'dim7', 'mMaj7', '7sus4', 'aug7'] },
    { name: 'Sixths', desc: 'Adds major 6 and minor 6', items: ['maj7', 'dom7', 'min7', 'm7b5', 'dim7', 'mMaj7', '7sus4', 'aug7', 'maj6', 'min6'] },
    { name: 'Inverted', desc: 'The big five, in any inversion', items: ['maj7', 'dom7', 'min7', 'm7b5', 'dim7'] },
  ],
  { invert: [4] },
);

const extended = makeChordQualityExercise(
  'extended',
  'Extended Chords',
  'Neo-soul and jazz colours: 9ths, 13ths, altered',
  'sparkles',
  [
    { name: 'Ninths', desc: 'add9, maj9, m9, 9', items: ['add9', 'maj9', 'min9', 'dom9'] },
    { name: 'Rich voicings', desc: 'Adds 6/9 and 13', items: ['add9', 'maj9', 'min9', 'dom9', '69', 'dom13'] },
    { name: 'Altered', desc: 'Adds 7♭9 and 7♯9', items: ['add9', 'maj9', 'min9', 'dom9', '69', 'dom13', '7b9', '7s9'] },
  ],
);

const INV_LABEL: Record<string, string> = { root: 'Root position', '1st': '1st inversion', '2nd': '2nd inversion', '3rd': '3rd inversion' };
const inversions: ExerciseDef = {
  id: 'inversions',
  title: 'Inversions',
  subtitle: 'Which note is in the bass?',
  category: 'chords',
  icon: 'swap-vertical',
  guide: 'chords',
  levels: [
    { name: 'Major triads', desc: 'Root, 1st and 2nd inversion', items: ['root', '1st', '2nd'] },
    { name: 'Major & minor', desc: 'Both triad qualities', items: ['root', '1st', '2nd'] },
    { name: 'Seventh chords', desc: 'Dominant 7ths: four positions', items: ['root', '1st', '2nd', '3rd'] },
  ],
  itemLabel: (i) => INV_LABEL[i],
  generate(level, ctx) {
    const items = this.levels[level].items;
    const inv = ctx.pickItem(items);
    const quality = level === 2 ? 'dom7' : level === 1 ? pick(['maj', 'min'] as const) : 'maj';
    const root = randInt(50, 60);
    const render = (id: string) => pb(block(buildChord(root, chordById(quality).intervals, items.indexOf(id)), ctx.instrument, 0, 1.8), ctx.instrument);
    const bassNames = ['the root', 'the 3rd', 'the 5th', 'the 7th'];
    return {
      key: qkey(this.id),
      prompt: 'Which inversion is this?',
      playback: render(inv),
      reference: single(buildChord(root, chordById(quality).intervals, items.indexOf(inv))[0], ctx.instrument, 1),
      referenceLabel: 'Bass note',
      options: items.map((i) => ({ id: i, label: INV_LABEL[i] })),
      mode: 'single',
      answer: [inv],
      explanation: `${INV_LABEL[inv]}: ${bassNames[items.indexOf(inv)]} is in the bass. ${inv === 'root' ? 'The most stable, grounded sound.' : inv === '2nd' ? 'Second inversion feels floating and unstable (a "6/4").' : 'Lighter and smoother than root position.'}`,
      hear: (id) => render(id),
    };
  },
};

/* ================================================================== */
/* SCALES                                                              */
/* ================================================================== */

const scalesModes: ExerciseDef = {
  id: 'scales',
  title: 'Scales & Modes',
  subtitle: 'From brightest Lydian to darkest Locrian',
  category: 'scales',
  icon: 'stats-chart',
  guide: 'modes',
  levels: [
    { name: 'Major vs minor', desc: 'Ionian and Aeolian', items: ['ionian', 'aeolian'] },
    { name: 'Neighbour modes', desc: 'Adds Dorian and Mixolydian', items: ['ionian', 'aeolian', 'dorian', 'mixolydian'] },
    { name: 'All seven modes', desc: 'Adds Lydian, Phrygian, Locrian', items: ['lydian', 'ionian', 'mixolydian', 'dorian', 'aeolian', 'phrygian', 'locrian'] },
    { name: 'Exotic & minor', desc: 'Harmonic and melodic minor', items: ['ionian', 'aeolian', 'harmonic', 'melodic', 'dorian'] },
    { name: 'Pentatonic & symmetric', desc: 'Pentatonics, blues, whole tone', items: ['majPent', 'minPent', 'blues', 'wholeTone', 'ionian', 'aeolian'] },
  ],
  itemLabel: (i) => scaleById(i).name,
  generate(level, ctx) {
    const items = this.levels[level].items;
    const id = ctx.pickItem(items);
    const tonic = randInt(55, 64);
    const render = (sid: string) => {
      const steps = scaleById(sid).steps;
      const up = [...steps, 12].map((s) => tonic + s);
      const seq = [...up, ...up.slice(0, -1).reverse()];
      return pb(
        seq.map((m, i) => ({ midi: m, start: i * 0.24, dur: 0.32 })),
        ctx.instrument,
      );
    };
    const s = scaleById(id);
    return {
      key: qkey(this.id),
      prompt: 'Which scale or mode is this?',
      playback: render(id),
      reference: single(tonic, ctx.instrument, 1.2),
      referenceLabel: 'Tonic',
      options: items.map((i) => ({ id: i, label: scaleById(i).name })),
      mode: 'single',
      answer: [id],
      explanation: `${s.name}: ${s.character}.`,
      hear: (sid) => render(sid),
    };
  },
};

/* ================================================================== */
/* FUNCTIONAL HEARING                                                  */
/* ================================================================== */

const degreeOption = (id: string): Option => ({ id, label: degreeById(id).label, sub: degreeById(id).solfege });

const scaleDegrees: ExerciseDef = {
  id: 'scale-degrees',
  title: 'Scale Degrees',
  subtitle: 'Hear each note’s role in the key',
  category: 'functional',
  icon: 'locate',
  guide: 'functional',
  levels: [
    { name: 'The tonic triad', desc: '1, 3 and 5: the stable notes', items: ['1', '3', '5'] },
    { name: 'Lower five', desc: '1 through 5', items: ['1', '2', '3', '4', '5'] },
    { name: 'Full major scale', desc: 'All seven degrees', items: ['1', '2', '3', '4', '5', '6', '7'] },
    { name: 'Two octaves', desc: 'All seven, any register', items: ['1', '2', '3', '4', '5', '6', '7'] },
    { name: 'Chromatic', desc: 'All twelve, including ♭3, ♯4, ♭7…', items: DEGREES.map((d) => d.id) },
  ],
  itemLabel: (i) => `${degreeById(i).label} (${degreeById(i).solfege})`,
  generate(level, ctx) {
    const items = this.levels[level].items;
    const id = ctx.pickItem(items);
    const tonic = randInt(55, 65);
    const octShift = level >= 3 ? pick([-12, 0, 0, 12]) : 0;
    const base = tonic + octShift;
    const d = degreeById(id);
    const target = base + d.semitones;
    const path = resolutionPath(d.semitones).map((s) => base + s);
    return {
      key: qkey(this.id),
      prompt: 'Which scale degree is this note?',
      context: cadence(tonic, ctx.instrument),
      contextLabel: 'Key cadence',
      playback: single(target, ctx.instrument, 1.5),
      reference: cadence(tonic, ctx.instrument),
      referenceLabel: 'Cadence',
      options: items.map(degreeOption),
      mode: 'single',
      answer: [id],
      explanation: `${d.label} (${d.solfege}) in ${KEY_NAMES[pc(tonic)]} major. ${d.tendency}`,
      reveal: pb(path.map((m, i) => ({ midi: m, start: i * 0.42, dur: i === path.length - 1 ? 1.2 : 0.45 })), ctx.instrument),
      revealLabel: 'Resolve',
      hear: (oid) => single(base + degreeById(oid).semitones, ctx.instrument, 1.2),
    };
  },
};

const DIATONIC = ['1', '2', '3', '4', '5', '6', '7'];
const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];
const diatonicMidi = (tonic: number, idx: number) => tonic + Math.floor(idx / 7) * 12 + MAJOR_STEPS[((idx % 7) + 7) % 7];
const diatonicId = (idx: number) => DIATONIC[((idx % 7) + 7) % 7];

const melodicDictation: ExerciseDef = {
  id: 'melodic-dictation',
  title: 'Melodic Dictation',
  subtitle: 'Hear a melody, write it down by scale degree',
  category: 'functional',
  icon: 'musical-notes',
  guide: 'melody',
  levels: [
    { name: 'Three notes', desc: 'Degrees 1–3, starting on 1', items: ['1', '2', '3'] },
    { name: 'Five-finger', desc: 'Four notes within 1–5', items: ['1', '2', '3', '4', '5'] },
    { name: 'Full scale', desc: 'Four notes, any degree', items: DIATONIC },
    { name: 'Leaps', desc: 'Five notes with skips', items: DIATONIC },
    { name: 'Phrases', desc: 'Six-note phrases', items: DIATONIC },
  ],
  itemLabel: (i) => `${degreeById(i).label} (${degreeById(i).solfege})`,
  generate(level, ctx) {
    const lengths = [3, 4, 4, 5, 6];
    const n = lengths[level];
    const tonic = randInt(57, 65);
    const maxIdx = level === 0 ? 2 : level === 1 ? 4 : 7;
    const minIdx = level <= 1 ? 0 : -3;
    const maxStep = level >= 3 ? 4 : level === 2 ? 2 : 1;
    const idxs: number[] = [level <= 1 ? 0 : randInt(0, 4)];
    while (idxs.length < n) {
      const prev = idxs[idxs.length - 1];
      let step = randInt(-maxStep, maxStep);
      if (Math.random() < 0.55) step = Math.sign(step || 1); // prefer stepwise motion
      const next = prev + step;
      if (next < minIdx || next > maxIdx || next === prev) continue;
      idxs.push(next);
    }
    const ids = idxs.map(diatonicId);
    const melody = idxs.map((ix, i) => ({ midi: diatonicMidi(tonic, ix), start: i * 0.55, dur: i === idxs.length - 1 ? 1 : 0.55 }));
    return {
      key: qkey(this.id),
      prompt: `Write the ${n}-note melody by scale degree`,
      context: cadence(tonic, ctx.instrument),
      contextLabel: 'Key cadence',
      playback: pb(melody, ctx.instrument),
      reference: cadence(tonic, ctx.instrument),
      referenceLabel: 'Cadence',
      options: this.levels[level].items.map(degreeOption),
      mode: 'sequence',
      answer: ids,
      explanation: `The melody was ${ids.map((i) => degreeById(i).solfege).join(' – ')} in ${KEY_NAMES[pc(tonic)]} major.`,
      hear: (oid) => single(tonic + degreeById(oid).semitones, ctx.instrument, 0.9),
    };
  },
};

/* ================================================================== */
/* HARMONY / PROGRESSIONS                                              */
/* ================================================================== */

const numeralOption = (id: string): Option => ({ id, label: numeralLabel(id), sub: NUMERALS[id].fn.split(':')[0] });

const progressionDictation: ExerciseDef = {
  id: 'progressions',
  title: 'Chord Progressions',
  subtitle: 'Identify every chord by its Roman numeral',
  category: 'harmony',
  icon: 'git-network',
  guide: 'progressions',
  levels: [
    { name: 'Three chords', desc: 'I, IV and V: the backbone of popular music', items: ['I', 'IV', 'V'] },
    { name: 'Four chords', desc: 'Adds vi', items: ['I', 'IV', 'V', 'vi'] },
    { name: 'Diatonic', desc: 'Adds ii and iii', items: ['I', 'ii', 'iii', 'IV', 'V', 'vi'] },
    { name: 'Borrowed chords', desc: 'Adds ♭VII, iv and ♭VI', items: ['I', 'ii', 'IV', 'V', 'vi', 'bVII', 'iv', 'bVI'] },
    { name: 'Jazz sevenths', desc: 'Diatonic seventh chords', items: ['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7'] },
  ],
  itemLabel: (i) => numeralLabel(i),
  generate(level, ctx) {
    const items = this.levels[level].items;
    const tonicChord = items[0];
    const pool = items.filter((i) => i !== tonicChord);
    const tonic = randInt(57, 66) - 12;
    const seq: string[] = [];
    while (seq.length < 3) {
      const c = Math.random() < 0.7 ? ctx.pickItem(pool) : pick(items);
      if (c === (seq[seq.length - 1] ?? tonicChord)) continue;
      seq.push(c);
    }
    const all = [tonicChord, ...seq];
    return {
      key: qkey(this.id),
      prompt: 'The first chord is the tonic. Name chords 2–4.',
      playback: pb(progressionEvents(tonic, all, 1.05), ctx.instrument),
      reference: pb(progressionEvents(tonic, [tonicChord], 1.4), ctx.instrument),
      referenceLabel: 'Tonic chord',
      options: items.map(numeralOption),
      given: [numeralOption(tonicChord)],
      mode: 'sequence',
      answer: seq,
      explanation: `${all.map(numeralLabel).join(' – ')} in ${KEY_NAMES[pc(tonic)]} major. ${seq.map((s) => `${numeralLabel(s)}: ${NUMERALS[s].fn.toLowerCase()}`).join('. ')}.`,
      hear: (oid) => pb(progressionEvents(tonic, [tonicChord, oid], 1.0), ctx.instrument),
    };
  },
};

export const VOCAB: Record<string, { name: string; chords: string[]; style: string; note: string }> = {
  axis: { name: 'Axis', chords: ['I', 'V', 'vi', 'IV'], style: 'Pop', note: 'Behind hundreds of modern pop hits.' },
  doowop: { name: "50s / Doo-wop", chords: ['I', 'vi', 'IV', 'V'], style: 'Pop', note: 'Classic 1950s ballad loop.' },
  classic: { name: 'Three-chord', chords: ['I', 'IV', 'V', 'I'], style: 'Folk/Rock', note: 'The foundation of folk, rock and blues.' },
  minorplagal: { name: 'Minor plagal', chords: ['I', 'IV', 'iv', 'I'], style: 'Soul/Ballad', note: 'The IV turning minor is a tear-jerker.' },
  royal: { name: 'Royal Road', chords: ['IVmaj7', 'V7', 'iii7', 'vi7'], style: 'J-pop', note: 'The emotional engine of J-pop and anime.' },
  andalusian: { name: 'Andalusian', chords: ['i (minor)', 'bVII', 'bVI', 'V'], style: 'Flamenco', note: 'A descending minor cadence: dramatic, Spanish.' },
  epic: { name: '♭VI–♭VII–I', chords: ['I', 'bVI', 'bVII', 'I'], style: 'Rock/Film', note: 'Heroic borrowed-chord cadence.' },
  blues: { name: 'Blues', chords: ['I7', 'IV7', 'I7', 'V7'], style: 'Blues', note: 'Dominant sevenths everywhere.' },
  twofive: { name: 'ii–V–I', chords: ['ii7', 'V7', 'Imaj7', 'Imaj7'], style: 'Jazz', note: 'The most important progression in jazz.' },
  turnaround: { name: '6–2–5–1', chords: ['vi7', 'ii7', 'V7', 'Imaj7'], style: 'Jazz/Gospel', note: 'A turnaround that cycles back home.' },
  rhythm: { name: '1–6–2–5 (secondary)', chords: ['Imaj7', 'VI7', 'ii7', 'V7'], style: 'Jazz', note: 'The VI7 is a secondary dominant pulling to ii.' },
  threesix: { name: '3–6–2–5–1', chords: ['iii7', 'vi7', 'ii7', 'V7', 'Imaj7'], style: 'Gospel/Jazz', note: 'Chain of descending fifths into home.' },
  gospel14: { name: 'Gospel 1–4 passing', chords: ['I', 'I7', 'IV', '#iv°7', 'I'], style: 'Gospel', note: 'I7 tips into IV; a passing diminished climbs back home.' },
  backdoor: { name: 'Backdoor', chords: ['IVmaj7', 'iv6', 'bVII7', 'Imaj7'], style: 'Neo-soul/Jazz', note: 'Reaching home from ♭VII7 instead of V7.' },
};

const vocabLevels = [
  { name: 'Pop essentials', desc: 'Axis, Doo-wop, Three-chord, Minor plagal', items: ['axis', 'doowop', 'classic', 'minorplagal'] },
  { name: 'Colour & style', desc: 'Royal Road, Andalusian, Epic, Blues', items: ['royal', 'andalusian', 'epic', 'blues', 'axis'] },
  { name: 'Jazz vocabulary', desc: 'ii–V–I and turnarounds', items: ['twofive', 'turnaround', 'rhythm', 'threesix'] },
  { name: 'Gospel & neo-soul', desc: 'Passing chords and the backdoor', items: ['gospel14', 'backdoor', 'threesix', 'turnaround', 'minorplagal'] },
  { name: 'Everything', desc: 'The whole vocabulary', items: Object.keys(VOCAB) },
];

const progressionVocab: ExerciseDef = {
  id: 'progression-vocab',
  title: 'Progression Vocabulary',
  subtitle: 'Recognise famous progressions as whole “words”',
  category: 'harmony',
  icon: 'library',
  guide: 'progressions',
  levels: vocabLevels,
  itemLabel: (i) => VOCAB[i].name,
  generate(level, ctx) {
    const items = this.levels[level].items;
    const id = ctx.pickItem(items);
    const tonic = randInt(55, 64) - 12;
    const render = (vid: string) => pb(progressionEvents(tonic, VOCAB[vid].chords, 0.95), ctx.instrument);
    const v = VOCAB[id];
    return {
      key: qkey(this.id),
      prompt: 'Which progression is this?',
      playback: render(id),
      options: items.map((i) => ({ id: i, label: VOCAB[i].name, sub: VOCAB[i].chords.map((c) => numeralLabel(c.replace(' (minor)', ''))).join(' – ') })),
      mode: 'single',
      answer: [id],
      explanation: `${v.name} (${v.style}): ${v.chords.map((c) => numeralLabel(c.replace(' (minor)', ''))).join(' – ')}. ${v.note}`,
      hear: (vid) => render(vid),
    };
  },
};

/* ================================================================== */

export const EXERCISES: ExerciseDef[] = [
  pitchColors,
  chordColors,
  makeIntervalExercise('up'),
  makeIntervalExercise('down'),
  makeIntervalExercise('harm'),
  triads,
  sevenths,
  extended,
  inversions,
  scalesModes,
  scaleDegrees,
  melodicDictation,
  progressionDictation,
  progressionVocab,
];

export const exerciseById = (id: string) => EXERCISES.find((e) => e.id === id);

export type { GenContext, Question };
export { concat };
