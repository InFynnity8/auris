/**
 * The Learn library: theory and training-method guides with playable examples.
 * Research claims are cited in `sources`; keep them accurate when editing.
 */
import type { ToneName } from '../../constants/theme';
import type { Playback } from '../audio/synth';
import { VOCAB } from '../exercises/catalog';
import { block, cadence, pb, progressionEvents, single } from '../exercises/playback';
import { PITCH_COLORS } from '../music/colors';
import { CHORDS, INTERVALS, SCALES, buildChord, chordById, scaleById } from '../music/theory';

export type Block =
  | { t: 'p'; text: string }
  | { t: 'h'; text: string }
  | { t: 'list'; items: string[] }
  | { t: 'tip'; text: string }
  | { t: 'listen'; label: string; sub?: string; play: () => Playback; color?: string }
  | { t: 'table'; head: string[]; rows: string[][] }
  | { t: 'cta'; exercise: string; label: string };

export type Guide = {
  slug: string;
  title: string;
  subtitle: string;
  minutes: number;
  icon: string;
  tone: ToneName;
  blocks: Block[];
  sources?: { label: string; url: string }[];
};

const P = 'piano' as const;
const ivPlay = (semis: number) => () => pb([{ midi: 60, start: 0, dur: 0.7 }, { midi: 60 + semis, start: 0.75, dur: 1.2 }], P);
const chordPlay = (id: string) => () => pb(block(buildChord(57, chordById(id).intervals), P, 0, 1.8), P);
const scalePlay = (id: string) => () => {
  const up = [...scaleById(id).steps, 12].map((s) => 60 + s);
  return pb(up.map((m, i) => ({ midi: m, start: i * 0.25, dur: i === up.length - 1 ? 1 : 0.3 })), P);
};
const progPlay = (chords: string[]) => () => pb(progressionEvents(48, chords, 0.95), P);

export const GUIDES: Guide[] = [
  {
    slug: 'start-here',
    title: 'How ear training works',
    subtitle: 'Relative vs. absolute pitch, and how to practise',
    minutes: 5,
    icon: 'compass',
    tone: 'orange',
    blocks: [
      { t: 'p', text: 'Ear training is the skill of turning what you hear into musical understanding: naming the notes, chords and progressions in a song, singing what you imagine, and playing by ear. It is a perceptual skill, which means it grows from many short, focused repetitions with immediate feedback. Auris is built around exactly that loop.' },
      { t: 'h', text: 'Two kinds of hearing' },
      { t: 'list', items: [
        'Relative pitch: hearing notes in relation to each other (intervals, scale degrees, chord functions). This is the skill nearly every professional relies on, and anyone can develop it.',
        'Absolute (perfect) pitch: naming a note with no reference at all, the way you name a colour. It is rare, but research shows adults can improve at it with training (see the Perfect Pitch guide).',
      ] },
      { t: 'p', text: 'The two support each other. Pitch Colors and Chord Colors train absolute hearing; everything else in Auris trains relative hearing. A balanced routine includes both.' },
      { t: 'h', text: 'Principles behind every drill' },
      { t: 'list', items: [
        'Start with big contrasts, then refine. Each exercise begins with only two or three very different answers and adds more as you master them.',
        'Adaptive repetition. Items you miss come back more often; items you know come back less.',
        'Compare, don’t just correct. After every answer, tap any option to hear what it would have sounded like. Hearing the difference is what rewires your ear.',
        'Context matters. Functional drills play a cadence first so you hear notes inside a key, the way music actually works.',
        'Short and daily beats long and rare. Ten focused minutes every day outperforms an hour once a week.',
      ] },
      { t: 'tip', text: 'Sing along. Humming the interval or melody before you answer engages your inner hearing (audiation) and makes the sound stick.' },
      { t: 'h', text: 'A suggested path' },
      { t: 'list', items: [
        'Week 1–2: Intervals (Foundations), Triads (Major vs minor), Scale Degrees (tonic triad), Pitch Colors level 1.',
        'Week 3–6: Add Chord Progressions (three chords) and Melodic Dictation. Push intervals to “All”.',
        'Month 2+: Seventh chords, modes, Progression Vocabulary, and more Pitch Colors levels.',
      ] },
      { t: 'cta', exercise: 'intervals-up', label: 'Start with ascending intervals' },
    ],
  },
  {
    slug: 'perfect-pitch',
    title: 'Perfect pitch: hearing notes as colours',
    subtitle: 'What absolute pitch is, what research says, and the method',
    minutes: 8,
    icon: 'color-palette',
    tone: 'ebony',
    blocks: [
      { t: 'p', text: 'Absolute pitch (AP), often called perfect pitch, is the ability to identify or produce a note without any reference tone. People who have it often describe notes as having a distinct identity, almost like colours. Jacob Collier, for example, has described his perfect pitch as an inner geography of notes, and explores the microtones between the twelve notes to stretch it.' },
      { t: 'h', text: 'Can adults learn it?' },
      { t: 'p', text: 'For a long time AP was considered something you either have from early childhood or never get. Recent studies are more optimistic:' },
      { t: 'list', items: [
        'Van Hedger, Heald & Nusbaum (2019, PLOS ONE) trained adults selected for strong auditory working memory over about eight weeks. Some reached note-naming accuracy comparable to people with genuine AP.',
        'Wong and colleagues (2020, Attention, Perception & Psychophysics) gave adults 12–40 hours of gamified, personalised training. Most improved, and 6 of 43 learned to name all twelve pitches.',
      ] },
      { t: 'p', text: 'The honest picture: most adults improve meaningfully, a minority reach full twelve-note accuracy, and progress takes many hours spread over weeks. Auris structures that training for you.' },
      { t: 'h', text: 'The Pitch Colors method' },
      { t: 'list', items: [
        'Every pitch class has a colour and a character. Colours follow the circle of fifths, so C and C♯ (the easiest pair to confuse) sit on opposite sides of the wheel.',
        'Begin with just two very different notes (C and F♯) and add notes one at a time only after you reach about 85% accuracy.',
        'Notes are played in different octaves (from level 4) so you learn the note’s identity (its chroma), not just how high it is.',
        'An optional “ear reset” scatter plays before each note so you can’t cheat by comparing with the previous answer. That would be relative pitch, not absolute.',
        'Switch instruments in Settings (or choose “Mix”) so your note memories generalise beyond one timbre.',
      ] },
      { t: 'h', text: 'Chord Colors: the Eguchi approach' },
      { t: 'p', text: 'The Eguchi method, developed in Japan for young children, starts with chords instead of single notes: each chord is paired with a coloured flag, and new chords are added gradually over weeks. Only later are single notes introduced. A published longitudinal case study (Sakakibara, 1999) followed a child through this kind of training and described a shift from judging pitch by height to hearing pitch “colour” (chroma). Chord Colors adapts that idea: each chord is always played at the same pitch, so its colour is fixed.' },
      { t: 'h', text: 'Meet the twelve colours' },
      ...PITCH_COLORS.map<Block>((c) => ({ t: 'listen', label: `${c.name}: ${c.character}`, sub: c.imagery, color: c.color, play: () => single(60 + c.pc, P, 1.6) })),
      { t: 'tip', text: 'Use the Pitch Lab to live with one note per day: listen to the “note of the day” many times, hum it in the morning, and check yourself later without a reference.' },
      { t: 'cta', exercise: 'pitch-colors', label: 'Start Pitch Colors' },
    ],
    sources: [
      { label: 'Van Hedger, Heald & Nusbaum (2019). Absolute pitch can be learned by some adults. PLOS ONE.', url: 'https://pubmed.ncbi.nlm.nih.gov/31550277/' },
      { label: 'Wong, Lui, Yip & Wong (2020). Is it impossible to acquire absolute pitch in adulthood? Attention, Perception & Psychophysics 82, 1407–1430.', url: 'https://link.springer.com/article/10.3758/s13414-019-01869-3' },
      { label: 'Sakakibara (1999). A longitudinal study of a process for acquiring absolute pitch. Japanese Journal of Educational Psychology.', url: 'https://www.jstage.jst.go.jp/article/jjep1953/47/1/47_19/_article/-char/en' },
      { label: 'MusicTech: Jacob Collier on microtonality and perfect pitch.', url: 'https://www.musictech.net/news/music/jacob-collier-microtonality-deliberate-effort-break-perfect-pitch-open/' },
    ],
  },
  {
    slug: 'intervals',
    title: 'Intervals',
    subtitle: 'The building blocks of melody and harmony',
    minutes: 6,
    icon: 'resize',
    tone: 'ivory',
    blocks: [
      { t: 'p', text: 'An interval is the distance between two notes, measured in semitones (one piano key to the next). Every melody is a chain of intervals and every chord is a stack of them, so interval recognition underpins everything else.' },
      { t: 'h', text: 'Three ways to hear them' },
      { t: 'list', items: ['Ascending (melodic, low → high)', 'Descending (melodic, high → low), usually harder at first', 'Harmonic (both notes together): you hear the blend, or consonance, rather than the motion'] },
      { t: 'h', text: 'Every interval, with a song to remember it' },
      ...INTERVALS.map<Block>((i) => ({ t: 'listen', label: `${i.name} (${i.semitones})`, sub: [i.up && `↑ ${i.up}`, i.down && `↓ ${i.down}`, i.character].filter(Boolean).join(' · '), play: ivPlay(i.semitones) })),
      { t: 'tip', text: 'Reference songs get you started, but aim to recognise each interval by its own sound and feel. Once you no longer need to sing the song, the interval is truly yours.' },
      { t: 'cta', exercise: 'intervals-up', label: 'Practise ascending intervals' },
    ],
  },
  {
    slug: 'chords',
    title: 'Chords: qualities and colours',
    subtitle: 'Triads, sevenths, extensions and inversions',
    minutes: 7,
    icon: 'layers',
    tone: 'ebony',
    blocks: [
      { t: 'p', text: 'A chord’s quality comes from the intervals stacked above its root. Learn to hear the overall “mood” first (bright, dark, tense, dreamy), then the individual ingredients.' },
      { t: 'h', text: 'Triads' },
      { t: 'table', head: ['Chord', 'Formula', 'Sound'], rows: [
        ['Major', '1 3 5', 'Bright, stable'],
        ['Minor', '1 ♭3 5', 'Dark, sad'],
        ['Diminished', '1 ♭3 ♭5', 'Tense, unstable'],
        ['Augmented', '1 3 ♯5', 'Dreamy, unresolved'],
        ['sus2 / sus4', '1 2 5 / 1 4 5', 'Open, hanging'],
      ] },
      ...['maj', 'min', 'dim', 'aug', 'sus4'].map<Block>((id) => ({ t: 'listen', label: chordById(id).name, sub: chordById(id).character, play: chordPlay(id) })),
      { t: 'h', text: 'Seventh chords' },
      { t: 'p', text: 'Adding a seventh gives harmony its jazz, soul and gospel colour. The big three: major 7 (lush), dominant 7 (bluesy, pulls home) and minor 7 (smooth).' },
      ...['maj7', 'dom7', 'min7', 'm7b5', 'dim7'].map<Block>((id) => ({ t: 'listen', label: chordById(id).name, sub: chordById(id).character, play: chordPlay(id) })),
      { t: 'h', text: 'Extensions: 9ths, 11ths, 13ths' },
      { t: 'p', text: 'Extensions are notes stacked beyond the octave. They don’t change a chord’s function, they add colour. This is the sound world of neo-soul, gospel and modern jazz.' },
      ...['maj9', 'min9', 'dom13', '7s9'].map<Block>((id) => ({ t: 'listen', label: chordById(id).name, sub: chordById(id).character, play: chordPlay(id) })),
      { t: 'h', text: 'Inversions' },
      { t: 'p', text: 'An inversion puts a note other than the root in the bass. Listen to the lowest note: root position sounds grounded, first inversion lighter, second inversion floating.' },
      { t: 'tip', text: 'Trick: hum the lowest note you hear, then decide whether it is the root, 3rd or 5th of the chord.' },
      { t: 'cta', exercise: 'triads', label: 'Practise triads' },
    ],
  },
  {
    slug: 'modes',
    title: 'Scales and modes: the brightness ladder',
    subtitle: 'From Lydian (brightest) to Locrian (darkest)',
    minutes: 6,
    icon: 'stats-chart',
    tone: 'amber',
    blocks: [
      { t: 'p', text: 'The seven modes of the major scale can be ordered from brightest to darkest. Each step down the ladder lowers exactly one note by a semitone. Hearing modes this way, as degrees of brightness, is far more musical than memorising their step patterns.' },
      ...SCALES.filter((s) => s.brightness).sort((a, b) => b.brightness! - a.brightness!).map<Block>((s) => ({ t: 'listen', label: s.name, sub: s.character, play: scalePlay(s.id) })),
      { t: 'h', text: 'Beyond the modes' },
      ...['harmonic', 'melodic', 'majPent', 'blues'].map<Block>((id) => ({ t: 'listen', label: scaleById(id).name, sub: scaleById(id).character, play: scalePlay(id) })),
      { t: 'tip', text: 'Listen for the characteristic note: Lydian’s raised 4th, Mixolydian’s ♭7, Dorian’s natural 6th, Phrygian’s ♭2.' },
      { t: 'cta', exercise: 'scales', label: 'Practise scales & modes' },
    ],
  },
  {
    slug: 'functional',
    title: 'Functional hearing: scale degrees',
    subtitle: 'Hear every note as a role within the key',
    minutes: 6,
    icon: 'locate',
    tone: 'copper',
    blocks: [
      { t: 'p', text: 'Once a key is established, each note takes on a personality: 1 (Do) feels like home, 7 (Ti) leans hard toward home, 4 (Fa) wants to fall to 3. Recognising these tendencies is how musicians transcribe melodies and play by ear in any key.' },
      { t: 'p', text: 'Auris uses the cadence method: a short I–IV–V–I progression fixes the key in your ear, then a single note plays. After you answer, the note resolves step by step to the tonic so you feel its pull.' },
      { t: 'listen', label: 'Cadence in C major', sub: 'I – IV – V – I', play: () => cadence(60, P) },
      { t: 'table', head: ['Degree', 'Solfège', 'Feeling'], rows: [
        ['1', 'Do', 'Home, total rest'], ['2', 'Re', 'Gentle, steps down'], ['3', 'Mi', 'Bright, stable'], ['4', 'Fa', 'Restless, falls to 3'],
        ['5', 'Sol', 'Strong, secondary home'], ['6', 'La', 'Sweet, slightly sad'], ['7', 'Ti', 'Leading tone, pulls up to 1'],
      ] },
      { t: 'tip', text: 'When unsure, sing from the note back to Do. The path you sing tells you where you started.' },
      { t: 'cta', exercise: 'scale-degrees', label: 'Practise scale degrees' },
    ],
  },
  {
    slug: 'melody',
    title: 'Melodic dictation',
    subtitle: 'Write down what you hear',
    minutes: 4,
    icon: 'musical-notes',
    tone: 'copper',
    blocks: [
      { t: 'p', text: 'Melodic dictation combines everything: key sense, scale degrees, intervals and memory. It’s the core skill for transcribing songs and learning music by ear.' },
      { t: 'h', text: 'A reliable process' },
      { t: 'list', items: [
        'Listen once without answering. Sing it back.',
        'Find the first note’s degree relative to the tonic (sing down to Do).',
        'Follow the contour: does each note step, skip or leap, and up or down?',
        'Anchor on stable notes (1, 3, 5) and fill in the rest.',
        'Replay as often as you need. Replays aren’t penalised.',
      ] },
      { t: 'cta', exercise: 'melodic-dictation', label: 'Practise melodic dictation' },
    ],
  },
  {
    slug: 'progressions',
    title: 'Progressions and harmonic vocabulary',
    subtitle: 'Roman numerals, functions and the vocabulary approach',
    minutes: 8,
    icon: 'git-network',
    tone: 'ember',
    blocks: [
      { t: 'p', text: 'Roman numerals name chords by their position in the key (I, ii, iii, IV, V, vi, vii°), so a progression learned in one key is recognised in every key. Upper case means major, lower case means minor.' },
      { t: 'h', text: 'Three functions' },
      { t: 'list', items: ['Tonic (I, vi, iii): rest and home', 'Predominant (IV, ii): moving away', 'Dominant (V, vii°): tension that wants to resolve home'] },
      { t: 'h', text: 'The vocabulary approach' },
      { t: 'p', text: 'Gospel and jazz educators, such as Sean Wilson, who teaches gospel and jazz piano by ear, stress building musical vocabulary: learning common progressions as complete phrases, the way you learn words rather than letters. When a 6–2–5–1 or a passing diminished chord is in your vocabulary, you recognise it instantly in a song instead of decoding it chord by chord.' },
      ...['axis', 'twofive', 'turnaround', 'gospel14', 'backdoor', 'andalusian'].map<Block>((id) => ({ t: 'listen', label: VOCAB[id].name, sub: `${VOCAB[id].style} · ${VOCAB[id].note}`, play: progPlay(VOCAB[id].chords) })),
      { t: 'tip', text: 'Listen to the bass line first. Most progressions are easiest to identify by the movement of the lowest note.' },
      { t: 'cta', exercise: 'progressions', label: 'Practise chord progressions' },
      { t: 'cta', exercise: 'progression-vocab', label: 'Build your vocabulary' },
    ],
  },
  {
    slug: 'practice-plan',
    title: 'Designing your daily practice',
    subtitle: 'A 15-minute routine that compounds',
    minutes: 4,
    icon: 'calendar',
    tone: 'amber',
    blocks: [
      { t: 'p', text: 'Consistency beats intensity. Set a daily goal in Settings and use this template:' },
      { t: 'table', head: ['Minutes', 'Activity'], rows: [
        ['2', 'Pitch Lab: listen to the note of the day, hum it'],
        ['4', 'Pitch Colors or Chord Colors'],
        ['4', 'One relative-pitch drill (intervals, chords or degrees)'],
        ['4', 'Progressions or melodic dictation'],
        ['1', 'Review your weakest items on the Progress tab'],
      ] },
      { t: 'h', text: 'Beyond the app' },
      { t: 'list', items: [
        'Transcribe a few bars of a song you love every week.',
        'Sing scales and intervals with solfège.',
        'Play by ear: pick out melodies and bass lines on an instrument.',
        'Listen actively: name the progression of every chorus you hear.',
      ] },
      { t: 'tip', text: 'Plateaus are normal. When an exercise feels stuck, drop back one level for a session to rebuild confidence, then return.' },
    ],
  },
  {
    slug: 'chord-reference',
    title: 'Chord reference',
    subtitle: 'Every chord in Auris, playable',
    minutes: 3,
    icon: 'book',
    tone: 'ivory',
    blocks: CHORDS.map<Block>((c) => ({ t: 'listen', label: `${c.name} (C${c.symbol})`, sub: c.character, play: chordPlay(c.id) })),
  },
];

export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);
