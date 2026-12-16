/**
 * Pitch Colors: every pitch class gets a colour and a "character".
 *
 * Hues follow the circle of fifths (C → G → D → A …), so harmonically related
 * notes share neighbouring hues, while notes a semitone apart (C vs C♯, the
 * hardest pair to tell apart) land on opposite sides of the colour wheel.
 * The characters are mnemonics to attach to each note's sound: they are
 * personal associations to build on, not scientific facts.
 */

export type PitchColor = {
  pc: number;
  name: string;
  color: string;
  soft: string;
  character: string;
  imagery: string;
};

const FIFTHS_ORDER = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];

const BASE: Omit<PitchColor, 'color' | 'soft'>[] = [
  { pc: 0, name: 'C', character: 'Plain, solid, centred', imagery: 'A red brick: simple and grounded' },
  { pc: 1, name: 'D♭', character: 'Soft, veiled, velvety', imagery: 'Deep blue velvet' },
  { pc: 2, name: 'D', character: 'Bright, ringing, triumphant', imagery: 'Sunlight on brass' },
  { pc: 3, name: 'E♭', character: 'Warm, heroic, rounded', imagery: 'A violet sunset' },
  { pc: 4, name: 'E', character: 'Sharp, clear, piercing', imagery: 'A green laser' },
  { pc: 5, name: 'F', character: 'Mellow, pastoral, relaxed', imagery: 'Rose petals' },
  { pc: 6, name: 'F♯', character: 'Glassy, brilliant, edgy', imagery: 'Ice-blue crystal' },
  { pc: 7, name: 'G', character: 'Open, sunny, honest', imagery: 'An orange-gold field' },
  { pc: 8, name: 'A♭', character: 'Dark, dreamy, lush', imagery: 'Indigo night sky' },
  { pc: 9, name: 'A', character: 'Confident, resonant, firm', imagery: 'Fresh lime' },
  { pc: 10, name: 'B♭', character: 'Round, brassy, noble', imagery: 'Magenta silk' },
  { pc: 11, name: 'B', character: 'Bright, tense, edge-of-light', imagery: 'Turquoise water' },
];

function hsl(h: number, s: number, l: number) {
  return `hsl(${Math.round(h)}, ${s}%, ${l}%)`;
}

export const PITCH_COLORS: PitchColor[] = BASE.map((b) => {
  const hue = (FIFTHS_ORDER.indexOf(b.pc) * 30 + 0) % 360; // C = 0° (red)
  return { ...b, color: hsl(hue, 82, 60), soft: hsl(hue, 70, 18) };
});

export const pitchColor = (pitchClass: number) => PITCH_COLORS[((pitchClass % 12) + 12) % 12];
