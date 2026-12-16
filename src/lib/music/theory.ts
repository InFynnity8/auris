/**
 * Core music theory: pitch classes, intervals, chords, scales, roman numerals.
 * Everything is expressed in MIDI note numbers (60 = middle C = C4).
 */

export const NOTE_NAMES_SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'] as const;
export const NOTE_NAMES_FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'] as const;
/** Conventional names used in the UI (enharmonic pair for black keys). */
export const NOTE_LABELS = ['C', 'C♯/D♭', 'D', 'D♯/E♭', 'E', 'F', 'F♯/G♭', 'G', 'G♯/A♭', 'A', 'A♯/B♭', 'B'] as const;

/** Most readable spelling for each pitch class as a key/root name. */
export const KEY_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'] as const;

export const pc = (midi: number) => ((midi % 12) + 12) % 12;
export const octaveOf = (midi: number) => Math.floor(midi / 12) - 1;
export const midiToFreq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
export const noteName = (midi: number, withOctave = true) =>
  `${KEY_NAMES[pc(midi)]}${withOctave ? octaveOf(midi) : ''}`;

/* ------------------------------------------------------------------ */
/* Intervals                                                           */
/* ------------------------------------------------------------------ */

export type IntervalDef = {
  id: string;
  semitones: number;
  name: string;
  short: string;
  /** Reference songs used as mnemonics. */
  up?: string;
  down?: string;
  character: string;
};

export const INTERVALS: IntervalDef[] = [
  { id: 'm2', semitones: 1, name: 'Minor 2nd', short: 'm2', up: 'Jaws theme', down: 'Für Elise', character: 'Tense, rubbing, menacing' },
  { id: 'M2', semitones: 2, name: 'Major 2nd', short: 'M2', up: 'Happy Birthday ("py-Birth")', down: 'Mary Had a Little Lamb', character: 'A plain step, open and unresolved' },
  { id: 'm3', semitones: 3, name: 'Minor 3rd', short: 'm3', up: 'Greensleeves', down: 'Hey Jude', character: 'Sad, tender, the core of minor' },
  { id: 'M3', semitones: 4, name: 'Major 3rd', short: 'M3', up: 'When the Saints Go Marching In', down: 'Swing Low, Sweet Chariot', character: 'Bright, happy, the core of major' },
  { id: 'P4', semitones: 5, name: 'Perfect 4th', short: 'P4', up: 'Here Comes the Bride', down: 'Eine kleine Nachtmusik', character: 'Open, bugle-like, a call to attention' },
  { id: 'TT', semitones: 6, name: 'Tritone', short: 'TT', up: 'The Simpsons theme / "Maria"', character: 'Unstable, eerie, wants to resolve' },
  { id: 'P5', semitones: 7, name: 'Perfect 5th', short: 'P5', up: 'Twinkle Twinkle Little Star', down: 'The Flintstones', character: 'Hollow, strong, powerful' },
  { id: 'm6', semitones: 8, name: 'Minor 6th', short: 'm6', up: 'The Entertainer (E→C)', character: 'Bittersweet, yearning' },
  { id: 'M6', semitones: 9, name: 'Major 6th', short: 'M6', up: 'My Bonnie Lies Over the Ocean', down: 'Nobody Knows the Trouble I\'ve Seen', character: 'Warm, sweet, nostalgic' },
  { id: 'm7', semitones: 10, name: 'Minor 7th', short: 'm7', up: '"Somewhere" (West Side Story)', character: 'Bluesy, suspended, dominant-like' },
  { id: 'M7', semitones: 11, name: 'Major 7th', short: 'M7', up: 'Take On Me (chorus)', character: 'Dreamy, sharp, one step short of home' },
  { id: 'P8', semitones: 12, name: 'Octave', short: 'P8', up: 'Somewhere Over the Rainbow', character: 'The same note, higher: pure and complete' },
];

export const intervalById = (id: string) => INTERVALS.find((i) => i.id === id)!;

/* ------------------------------------------------------------------ */
/* Chords                                                              */
/* ------------------------------------------------------------------ */

export type ChordDef = { id: string; name: string; symbol: string; intervals: number[]; character: string };

export const CHORDS: ChordDef[] = [
  { id: 'maj', name: 'Major', symbol: '', intervals: [0, 4, 7], character: 'Stable, bright, resolved' },
  { id: 'min', name: 'Minor', symbol: 'm', intervals: [0, 3, 7], character: 'Dark, reflective, sad' },
  { id: 'dim', name: 'Diminished', symbol: '°', intervals: [0, 3, 6], character: 'Tense, unstable, suspenseful' },
  { id: 'aug', name: 'Augmented', symbol: '+', intervals: [0, 4, 8], character: 'Dreamy, unresolved, expanding' },
  { id: 'sus2', name: 'Suspended 2nd', symbol: 'sus2', intervals: [0, 2, 7], character: 'Open, airy, neither major nor minor' },
  { id: 'sus4', name: 'Suspended 4th', symbol: 'sus4', intervals: [0, 5, 7], character: 'Hanging, wants to fall to major' },
  { id: 'maj7', name: 'Major 7th', symbol: 'maj7', intervals: [0, 4, 7, 11], character: 'Lush, jazzy, sophisticated' },
  { id: 'dom7', name: 'Dominant 7th', symbol: '7', intervals: [0, 4, 7, 10], character: 'Bluesy, driving, wants to resolve' },
  { id: 'min7', name: 'Minor 7th', symbol: 'm7', intervals: [0, 3, 7, 10], character: 'Mellow, smooth, soulful' },
  { id: 'm7b5', name: 'Half-diminished', symbol: 'm7♭5', intervals: [0, 3, 6, 10], character: 'Mysterious, leads to dominant' },
  { id: 'dim7', name: 'Diminished 7th', symbol: '°7', intervals: [0, 3, 6, 9], character: 'Dramatic, symmetric, horror-movie tension' },
  { id: 'mMaj7', name: 'Minor-major 7th', symbol: 'm(maj7)', intervals: [0, 3, 7, 11], character: 'Noir, spy-film, haunting' },
  { id: '7sus4', name: 'Dominant 7sus4', symbol: '7sus4', intervals: [0, 5, 7, 10], character: 'Gospel/soul suspension, floating' },
  { id: 'aug7', name: 'Augmented 7th', symbol: '7♯5', intervals: [0, 4, 8, 10], character: 'Pushing, strained dominant' },
  { id: 'maj6', name: 'Major 6th', symbol: '6', intervals: [0, 4, 7, 9], character: 'Sweet, vintage, swing-era' },
  { id: 'min6', name: 'Minor 6th', symbol: 'm6', intervals: [0, 3, 7, 9], character: 'Dark but elegant, bossa nova' },
  { id: 'add9', name: 'Add 9', symbol: 'add9', intervals: [0, 4, 7, 14], character: 'Shimmering, modern pop' },
  { id: 'maj9', name: 'Major 9th', symbol: 'maj9', intervals: [0, 4, 7, 11, 14], character: 'Neo-soul, warm, luxurious' },
  { id: 'dom9', name: 'Dominant 9th', symbol: '9', intervals: [0, 4, 7, 10, 14], character: 'Funky, full dominant' },
  { id: 'min9', name: 'Minor 9th', symbol: 'm9', intervals: [0, 3, 7, 10, 14], character: 'Silky, R&B, introspective' },
  { id: '7b9', name: 'Dominant 7♭9', symbol: '7♭9', intervals: [0, 4, 7, 10, 13], character: 'Dark dominant, classical/jazz minor' },
  { id: '7s9', name: 'Dominant 7♯9', symbol: '7♯9', intervals: [0, 4, 7, 10, 15], character: 'The "Hendrix chord": gritty, bluesy' },
  { id: 'dom13', name: 'Dominant 13th', symbol: '13', intervals: [0, 4, 10, 14, 21], character: 'Big-band, gospel, rich' },
  { id: '69', name: '6/9', symbol: '6/9', intervals: [0, 4, 9, 14], character: 'Final-chord jazz sparkle, pentatonic' },
];

export const chordById = (id: string) => CHORDS.find((c) => c.id === id)!;

/** Build a chord in close position on a root, optionally inverted. */
export function buildChord(root: number, intervals: number[], inversion = 0): number[] {
  const notes = intervals.map((i) => root + i);
  for (let k = 0; k < inversion; k++) {
    const n = notes.shift()!;
    notes.push(n + 12);
  }
  return notes;
}

/* ------------------------------------------------------------------ */
/* Scales & modes                                                      */
/* ------------------------------------------------------------------ */

export type ScaleDef = { id: string; name: string; steps: number[]; character: string; brightness?: number };

export const SCALES: ScaleDef[] = [
  { id: 'lydian', name: 'Lydian', steps: [0, 2, 4, 6, 7, 9, 11], character: 'Brightest mode: floating, magical (♯4)', brightness: 7 },
  { id: 'ionian', name: 'Major (Ionian)', steps: [0, 2, 4, 5, 7, 9, 11], character: 'Bright, happy, the reference', brightness: 6 },
  { id: 'mixolydian', name: 'Mixolydian', steps: [0, 2, 4, 5, 7, 9, 10], character: 'Major with a bluesy ♭7: rock & funk', brightness: 5 },
  { id: 'dorian', name: 'Dorian', steps: [0, 2, 3, 5, 7, 9, 10], character: 'Minor with a hopeful ♮6: soulful, jazzy', brightness: 4 },
  { id: 'aeolian', name: 'Natural minor (Aeolian)', steps: [0, 2, 3, 5, 7, 8, 10], character: 'Sad, serious, the reference minor', brightness: 3 },
  { id: 'phrygian', name: 'Phrygian', steps: [0, 1, 3, 5, 7, 8, 10], character: 'Dark, Spanish/flamenco (♭2)', brightness: 2 },
  { id: 'locrian', name: 'Locrian', steps: [0, 1, 3, 5, 6, 8, 10], character: 'Darkest: unstable diminished tonic', brightness: 1 },
  { id: 'harmonic', name: 'Harmonic minor', steps: [0, 2, 3, 5, 7, 8, 11], character: 'Exotic, classical, Middle-Eastern flavour' },
  { id: 'melodic', name: 'Melodic minor', steps: [0, 2, 3, 5, 7, 9, 11], character: 'Jazz minor: smooth, ambiguous' },
  { id: 'majPent', name: 'Major pentatonic', steps: [0, 2, 4, 7, 9], character: 'Folk, open, no half-steps' },
  { id: 'minPent', name: 'Minor pentatonic', steps: [0, 3, 5, 7, 10], character: 'Rock and blues soloing' },
  { id: 'blues', name: 'Blues', steps: [0, 3, 5, 6, 7, 10], character: 'Minor pentatonic + the "blue note" ♭5' },
  { id: 'wholeTone', name: 'Whole tone', steps: [0, 2, 4, 6, 8, 10], character: 'Dream-sequence, no gravity' },
];

export const scaleById = (id: string) => SCALES.find((s) => s.id === id)!;

/* ------------------------------------------------------------------ */
/* Scale degrees (functional hearing)                                  */
/* ------------------------------------------------------------------ */

export type DegreeDef = { id: string; semitones: number; solfege: string; label: string; diatonic: boolean; tendency: string };

export const DEGREES: DegreeDef[] = [
  { id: '1', semitones: 0, solfege: 'Do', label: '1', diatonic: true, tendency: 'Home. Completely stable: the point of rest.' },
  { id: 'b2', semitones: 1, solfege: 'Ra', label: '♭2', diatonic: false, tendency: 'Very dark and tense, collapses down to 1.' },
  { id: '2', semitones: 2, solfege: 'Re', label: '2', diatonic: true, tendency: 'Unstable but gentle; steps down to 1.' },
  { id: 'b3', semitones: 3, solfege: 'Me', label: '♭3', diatonic: false, tendency: 'The minor colour; sad, leans to 2 or 1.' },
  { id: '3', semitones: 4, solfege: 'Mi', label: '3', diatonic: true, tendency: 'Stable and bright; defines major.' },
  { id: '4', semitones: 5, solfege: 'Fa', label: '4', diatonic: true, tendency: 'Restless; strong pull down to 3.' },
  { id: '#4', semitones: 6, solfege: 'Fi', label: '♯4', diatonic: false, tendency: 'Tritone from home: unstable, pulls up to 5.' },
  { id: '5', semitones: 7, solfege: 'Sol', label: '5', diatonic: true, tendency: 'Strong and stable; a secondary home.' },
  { id: 'b6', semitones: 8, solfege: 'Le', label: '♭6', diatonic: false, tendency: 'Mournful; sinks down to 5.' },
  { id: '6', semitones: 9, solfege: 'La', label: '6', diatonic: true, tendency: 'Sweet, slightly unstable; moves to 5 or up to 7–1.' },
  { id: 'b7', semitones: 10, solfege: 'Te', label: '♭7', diatonic: false, tendency: 'Bluesy, mixolydian; falls to 6.' },
  { id: '7', semitones: 11, solfege: 'Ti', label: '7', diatonic: true, tendency: 'The leading tone: sharply pulls up to 1.' },
];

export const degreeById = (id: string) => DEGREES.find((d) => d.id === id)!;

/** Stepwise resolution path from a degree to the tonic, in semitones from tonic. */
export function resolutionPath(semitones: number): number[] {
  const major = [0, 2, 4, 5, 7, 9, 11, 12];
  const path: number[] = [semitones];
  let cur = semitones;
  // chromatic notes first step to the nearest diatonic neighbour in the direction of resolution
  if (!major.includes(cur)) {
    cur = cur === 6 ? 7 : cur - 1; // #4 → 5, flats fall
    path.push(cur);
  }
  if (cur <= 5) {
    // fall to 1
    for (let i = major.indexOf(cur) - 1; i >= 0; i--) path.push(major[i]);
  } else if (cur < 12) {
    // rise to 8
    for (let i = major.indexOf(cur) + 1; i < major.length; i++) path.push(major[i]);
  }
  return path;
}

/* ------------------------------------------------------------------ */
/* Roman numerals / harmonic function (relative to a major tonic)     */
/* ------------------------------------------------------------------ */

export type NumeralDef = { id: string; root: number; quality: string; fn: string };

export const NUMERALS: Record<string, NumeralDef> = {
  I: { id: 'I', root: 0, quality: 'maj', fn: 'Tonic: home base' },
  ii: { id: 'ii', root: 2, quality: 'min', fn: 'Predominant: gentle motion away from home' },
  iii: { id: 'iii', root: 4, quality: 'min', fn: 'Tonic substitute: soft and ambiguous' },
  IV: { id: 'IV', root: 5, quality: 'maj', fn: 'Subdominant: lift, openness ("Amen")' },
  V: { id: 'V', root: 7, quality: 'maj', fn: 'Dominant: tension that wants to go home' },
  vi: { id: 'vi', root: 9, quality: 'min', fn: 'Relative minor: emotional, bittersweet' },
  'vii°': { id: 'vii°', root: 11, quality: 'dim', fn: 'Leading-tone chord: dominant tension' },
  bVII: { id: 'bVII', root: 10, quality: 'maj', fn: 'Borrowed from minor: rock/mixolydian swagger' },
  bVI: { id: 'bVI', root: 8, quality: 'maj', fn: 'Borrowed from minor: epic, cinematic' },
  bIII: { id: 'bIII', root: 3, quality: 'maj', fn: 'Borrowed from minor: bold, rock' },
  iv: { id: 'iv', root: 5, quality: 'min', fn: 'Minor plagal: nostalgic, tear-jerking' },
  i: { id: 'i', root: 0, quality: 'min', fn: 'Minor tonic' },
  II: { id: 'II', root: 2, quality: 'maj', fn: 'Secondary dominant (V/V): lifting' },
  III: { id: 'III', root: 4, quality: 'maj', fn: 'Secondary dominant (V/vi): leads to vi' },
  Imaj7: { id: 'Imaj7', root: 0, quality: 'maj7', fn: 'Jazz tonic' },
  I7: { id: 'I7', root: 0, quality: 'dom7', fn: 'Tonic becomes dominant of IV (gospel/blues)' },
  ii7: { id: 'ii7', root: 2, quality: 'min7', fn: 'Jazz predominant' },
  iii7: { id: 'iii7', root: 4, quality: 'min7', fn: 'Tonic substitute' },
  IVmaj7: { id: 'IVmaj7', root: 5, quality: 'maj7', fn: 'Dreamy subdominant' },
  IV7: { id: 'IV7', root: 5, quality: 'dom7', fn: 'Blues subdominant' },
  V7: { id: 'V7', root: 7, quality: 'dom7', fn: 'Dominant 7th: maximum pull home' },
  vi7: { id: 'vi7', root: 9, quality: 'min7', fn: 'Relative minor 7th' },
  VI7: { id: 'VI7', root: 9, quality: 'dom7', fn: 'Secondary dominant V/ii' },
  III7: { id: 'III7', root: 4, quality: 'dom7', fn: 'Secondary dominant V/vi' },
  'bVII7': { id: 'bVII7', root: 10, quality: 'dom7', fn: 'Backdoor dominant' },
  '#iv°7': { id: '#iv°7', root: 6, quality: 'dim7', fn: 'Passing diminished (gospel)' },
  iv6: { id: 'iv6', root: 5, quality: 'min6', fn: 'Minor plagal colour' },
  'i (minor)': { id: 'i (minor)', root: 0, quality: 'min', fn: 'Minor tonic' },
};

/** Pretty-print a numeral id. */
export const numeralLabel = (id: string) => id.replace('b', '♭');

/* ------------------------------------------------------------------ */
/* Voicing / voice leading                                            */
/* ------------------------------------------------------------------ */

/**
 * Choose the inversion/octave of a chord (upper structure) that moves least
 * from the previous voicing, keeping it inside [low, high].
 */
export function voiceLead(prev: number[] | null, rootPc: number, intervals: number[], center = 64): number[] {
  const candidates: number[][] = [];
  for (let base = 48; base <= 72; base++) {
    if (pc(base) !== rootPc) continue;
    for (let inv = 0; inv < intervals.length; inv++) {
      const v = buildChord(base, intervals.map((i) => i % 24), inv);
      if (v[0] >= 52 && v[v.length - 1] <= 79) candidates.push(v);
    }
  }
  const score = (v: number[]) => {
    if (!prev) return Math.abs(avg(v) - center);
    // sum of minimal distances from each note to nearest previous note
    return v.reduce((s, n) => s + Math.min(...prev.map((p) => Math.abs(p - n))), 0) + Math.abs(avg(v) - center) * 0.3;
  };
  candidates.sort((a, b) => score(a) - score(b));
  return candidates[0] ?? buildChord(48 + rootPc, intervals);
}

const avg = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;

/* ------------------------------------------------------------------ */
/* Random helpers                                                      */
/* ------------------------------------------------------------------ */

export const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
export const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Plain-English interval between two notes: "up a Major 3rd", "down an Octave + Perfect 5th", "up 2 octaves". */
export function describeInterval(from: number, to: number): string {
  const d = to - from;
  if (d === 0) return 'the same note';
  const abs = Math.abs(d);
  const octaves = Math.floor(abs / 12);
  const rest = abs % 12;
  const restName = rest ? INTERVALS.find((i) => i.semitones === rest)!.name : '';
  const withArticle = (n: string) => `${/^[AEIOU]/.test(n) ? 'an' : 'a'} ${n}`;
  let phrase: string;
  if (octaves === 0) phrase = withArticle(restName);
  else if (octaves === 1) phrase = rest ? `an Octave + ${restName}` : 'an Octave';
  else phrase = rest ? `${octaves} octaves + ${withArticle(restName)}` : `${octaves} octaves`;
  return `${d > 0 ? 'up' : 'down'} ${phrase}`;
}
