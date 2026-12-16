import type { Instrument, Playback } from '../audio/synth';

export type CategoryId = 'pitch' | 'intervals' | 'chords' | 'scales' | 'functional' | 'harmony';

export type Option = { id: string; label: string; sub?: string; color?: string };

export type Question = {
  key: string;
  prompt: string;
  /** Played before the question on first play only (key-establishing cadence or ear-reset masker). */
  context?: Playback;
  contextLabel?: string;
  playback: Playback;
  /** Short reference sound, such as the root note, the tonic or the cadence. */
  reference?: Playback;
  referenceLabel?: string;
  options: Option[];
  mode: 'single' | 'sequence';
  answer: string[];
  /** Sequence answers already given to the learner (shown locked). */
  given?: Option[];
  explanation: string;
  /** Played after answering, for example the resolution of a scale degree to the tonic. */
  reveal?: Playback;
  revealLabel?: string;
  /** Play what a given option would have sounded like, to compare with the answer. */
  hear?: (optionId: string) => Playback | null;
};

export type LevelDef = { name: string; desc: string; items: string[] };

export type GenContext = {
  instrument: Instrument;
  /** Adaptive choice: weighs items the learner gets wrong more often. */
  pickItem: (items: string[]) => string;
  maskPitch: boolean;
};

export type ExerciseDef = {
  id: string;
  title: string;
  subtitle: string;
  category: CategoryId;
  icon: string;
  guide?: string;
  levels: LevelDef[];
  generate: (level: number, ctx: GenContext) => Question;
  /** Label of an item for stats screens. */
  itemLabel: (item: string) => string;
};
