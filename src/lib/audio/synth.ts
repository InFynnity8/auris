/**
 * The Auris sound engine. Renders a list of note events into one mono
 * Float32Array, so a whole question (cadence + chord + melody) has
 * sample-accurate timing on every platform.
 *
 * Signal chain: sampled instrument (or additive fallback) → per-note release
 * envelope → mix → optional room reverb → soft limiter.
 */
import { midiToFreq } from '../music/theory';
import { isSampled, renderSampledNote, type SampledInstrument } from './sampler';

export type Instrument = 'piano' | 'epiano' | 'organ' | 'strings' | 'guitar' | 'sine';
export const INSTRUMENTS: { id: Instrument; name: string; desc: string }[] = [
  { id: 'piano', name: 'Grand piano', desc: 'Concert grand (Yamaha C5 samples)' },
  { id: 'epiano', name: 'Electric piano', desc: 'Warm tine keys, stage-piano style' },
  { id: 'organ', name: 'Organ', desc: 'Drawbar organ, full sustain' },
  { id: 'strings', name: 'Strings', desc: 'String ensemble, smooth' },
  { id: 'guitar', name: 'Nylon guitar', desc: 'Classical guitar, plucked' },
  { id: 'sine', name: 'Pure tone', desc: 'No overtones: the hardest test' },
];

export type Reverb = 'off' | 'studio' | 'hall';
export const REVERBS: { id: Reverb; name: string }[] = [
  { id: 'off', name: 'Dry' },
  { id: 'studio', name: 'Studio' },
  { id: 'hall', name: 'Hall' },
];
let reverbSetting: Reverb = 'studio';
export const setReverb = (r: Reverb) => {
  reverbSetting = r;
};
export const getReverb = (): Reverb => reverbSetting;

export type NoteEvent = { midi: number; start: number; dur: number; vel?: number };
export type Playback = { events: NoteEvent[]; instrument?: Instrument };

export const SAMPLE_RATE = 32000;
const MAX_NOTE_SECONDS = 3.2;
const RELEASE = 0.12;

/* Sine lookup table: much faster than Math.sin on Hermes. */
const TABLE_SIZE = 4096;
const SINE = new Float32Array(TABLE_SIZE + 1);
for (let i = 0; i <= TABLE_SIZE; i++) SINE[i] = Math.sin((2 * Math.PI * i) / TABLE_SIZE);

type Partial = { ratio: number; amp: number; decay: number };

function partialsFor(inst: Instrument, freq: number): Partial[] {
  const out: Partial[] = [];
  switch (inst) {
    case 'piano': {
      const B = 0.00035; // string inharmonicity
      const bright = freq < 200 ? 1 : freq < 600 ? 0.85 : 0.6;
      for (let k = 1; k <= 12; k++) {
        out.push({
          ratio: k * Math.sqrt(1 + B * k * k),
          amp: (bright / Math.pow(k, 1.35)) * (k === 1 ? 1 : 0.9),
          decay: 1.1 + 0.55 * k + freq / 900,
        });
      }
      break;
    }
    case 'epiano':
      out.push({ ratio: 1, amp: 1, decay: 1.4 + freq / 1400 });
      out.push({ ratio: 2, amp: 0.25, decay: 2.5 });
      out.push({ ratio: 3, amp: 0.08, decay: 4 });
      out.push({ ratio: 14, amp: 0.05, decay: 18 }); // tine "bell"
      break;
    case 'strings':
      for (let k = 1; k <= 9; k++) out.push({ ratio: k, amp: 0.7 / k, decay: 0.05 });
      break;
    case 'organ':
      [1, 2, 3, 4, 6, 8].forEach((k, i) => out.push({ ratio: k, amp: [1, 0.8, 0.5, 0.4, 0.25, 0.2][i], decay: 0.02 }));
      break;
    case 'guitar':
      for (let k = 1; k <= 10; k++) out.push({ ratio: k, amp: 0.9 / Math.pow(k, 1.1), decay: 2 + 0.9 * k });
      break;
    case 'sine':
      out.push({ ratio: 1, amp: 1, decay: 0.25 });
      break;
  }
  return out;
}

const noteCache = new Map<string, Float32Array>();

/** Render one sustained note (natural decay, no release) once, then reuse it. */
function renderNote(midi: number, inst: Instrument): Float32Array {
  if (isSampled(inst)) {
    const key = `s:${inst}:${midi}`;
    const hit = noteCache.get(key);
    if (hit) return hit;
    const sampled = renderSampledNote(inst as SampledInstrument, midi, SAMPLE_RATE, MAX_NOTE_SECONDS);
    if (sampled) {
      if (noteCache.size > 300) noteCache.clear();
      noteCache.set(key, sampled);
      return sampled;
    }
    // samples not loaded yet (e.g. tests): fall through to the additive model
  }
  const key = `${inst}:${midi}`;
  const cached = noteCache.get(key);
  if (cached) return cached;

  const freq = midiToFreq(midi);
  const len = Math.floor(MAX_NOTE_SECONDS * SAMPLE_RATE);
  const buf = new Float32Array(len);
  const nyquist = SAMPLE_RATE / 2 - 500;
  const detunes = inst === 'piano' ? [1, 1.0007] : inst === 'strings' ? [0.998, 1, 1.002] : [1];
  const attack = inst === 'strings' ? 0.09 : inst === 'sine' || inst === 'organ' ? 0.012 : 0.004;

  for (const p of partialsFor(inst, freq)) {
    const f0 = freq * p.ratio;
    if (f0 >= nyquist) continue;
    for (const d of detunes) {
      const step = ((f0 * d) / SAMPLE_RATE) * TABLE_SIZE;
      let phase = Math.random() * TABLE_SIZE;
      const decayPerSample = Math.exp(-p.decay / SAMPLE_RATE);
      let env = p.amp / detunes.length;
      for (let i = 0; i < len; i++) {
        buf[i] += SINE[phase | 0] * env;
        phase += step;
        if (phase >= TABLE_SIZE) phase -= TABLE_SIZE;
        env *= decayPerSample;
      }
    }
  }
  // attack ramp
  const atk = Math.floor(attack * SAMPLE_RATE);
  for (let i = 0; i < atk && i < len; i++) buf[i] *= i / atk;
  // piano hammer "thump": short filtered noise burst
  if (inst === 'piano') {
    const n = Math.floor(0.012 * SAMPLE_RATE);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      lp += 0.3 * (Math.random() * 2 - 1 - lp);
      buf[i] += lp * 0.15 * (1 - i / n);
    }
  }
  // normalise each note to a consistent peak so registers sound even
  let peak = 0;
  for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(buf[i]));
  const gain = peak > 0 ? 0.6 / peak : 1;
  for (let i = 0; i < len; i++) buf[i] *= gain;

  if (noteCache.size > 300) noteCache.clear();
  noteCache.set(key, buf);
  return buf;
}

const REVERB_TAIL = { off: 0, studio: 0.6, hall: 1.3 } as const;

/** Audible length of a playback (without the reverb tail). */
export function playbackDuration(pb: Playback): number {
  return pb.events.reduce((m, e) => Math.max(m, e.start + Math.min(e.dur, MAX_NOTE_SECONDS) + RELEASE), 0);
}

/**
 * Freeverb-style room: four parallel damped comb filters into two series
 * all-pass filters. Tuned short and subtle so pitch stays clear for training.
 */
function applyReverb(buf: Float32Array, kind: Reverb) {
  if (kind === 'off') return;
  const scale = SAMPLE_RATE / 44100;
  const room = kind === 'hall' ? 0.84 : 0.74;
  const wet = kind === 'hall' ? 0.22 : 0.13;
  const damp = 0.3;
  const combs = [1116, 1188, 1277, 1356].map((d) => ({ buf: new Float32Array(Math.floor(d * scale)), i: 0, lp: 0 }));
  const allpasses = [556, 441].map((d) => ({ buf: new Float32Array(Math.floor(d * scale)), i: 0 }));
  for (let n = 0; n < buf.length; n++) {
    const x = buf[n] * 0.25;
    let y = 0;
    for (const c of combs) {
      const out = c.buf[c.i];
      c.lp = out * (1 - damp) + c.lp * damp;
      c.buf[c.i] = x + c.lp * room;
      if (++c.i >= c.buf.length) c.i = 0;
      y += out;
    }
    for (const a of allpasses) {
      const b = a.buf[a.i];
      a.buf[a.i] = y + b * 0.5;
      y = b - y;
      if (++a.i >= a.buf.length) a.i = 0;
    }
    buf[n] = buf[n] * (1 - wet * 0.5) + y * wet;
  }
}

/** Mix a playback into a single mono buffer in [-1, 1]. */
export function renderPlayback(pb: Playback, reverb: Reverb = reverbSetting): Float32Array {
  const inst = pb.instrument ?? 'piano';
  const total = Math.ceil((playbackDuration(pb) + REVERB_TAIL[reverb] + 0.05) * SAMPLE_RATE);
  const out = new Float32Array(Math.max(total, 1));
  const rel = Math.floor(RELEASE * SAMPLE_RATE);

  for (const ev of pb.events) {
    const note = renderNote(ev.midi, inst);
    const start = Math.floor(ev.start * SAMPLE_RATE);
    const hold = Math.min(Math.floor(Math.min(ev.dur, MAX_NOTE_SECONDS) * SAMPLE_RATE), note.length);
    const vel = ev.vel ?? 0.8;
    const end = Math.min(hold + rel, note.length);
    for (let i = 0; i < end; i++) {
      const o = start + i;
      if (o >= out.length) break;
      const r = i < hold ? 1 : 1 - (i - hold) / rel;
      out[o] += note[i] * vel * r;
    }
  }

  applyReverb(out, reverb);

  // soft limiter so dense chords never clip
  let peak = 0;
  for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
  const norm = peak > 0.95 ? 0.95 / peak : 1;
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * norm * 1.1) / Math.tanh(1.1);
  return out;
}

/** Encode mono float samples as a 16-bit PCM WAV file. */
export function encodeWav(samples: Float32Array, sampleRate = SAMPLE_RATE): Uint8Array {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(bytes.buffer);
  const writeStr = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return bytes;
}

export function clearNoteCache() {
  noteCache.clear();
}
