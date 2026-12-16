/**
 * Multi-sample instrument engine.
 *
 * Each sampled instrument ships one recording every minor third (C2–C7). A note
 * is rendered from the nearest recording, resampled with linear interpolation
 * (at most ±1.5 semitones, inaudible on these sources). Sample sets are loaded
 * lazily and kept in memory as Float32 PCM.
 */
import { SAMPLE_MANIFEST } from './sample-manifest';
import { loadAssetBytes } from './load-bytes';

export type SampledInstrument = keyof typeof SAMPLE_MANIFEST;
export const isSampled = (inst: string): inst is SampledInstrument => inst in SAMPLE_MANIFEST;

type SampleSet = { rate: number; notes: Map<number, Float32Array>; keys: number[]; gain: number };

const sets = new Map<SampledInstrument, SampleSet>();
const pending = new Map<SampledInstrument, Promise<SampleSet>>();

/** Parse a mono/stereo 16-bit PCM WAV into Float32 samples (first channel). */
export function parseWav(bytes: Uint8Array): { rate: number; data: Float32Array } {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (o: number) => String.fromCharCode(bytes[o], bytes[o + 1], bytes[o + 2], bytes[o + 3]);
  if (tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw new Error('Not a WAV file');
  let offset = 12;
  let rate = 0;
  let channels = 1;
  let bits = 16;
  while (offset + 8 <= bytes.length) {
    const id = tag(offset);
    const size = view.getUint32(offset + 4, true);
    const body = offset + 8;
    if (id === 'fmt ') {
      channels = view.getUint16(body + 2, true);
      rate = view.getUint32(body + 4, true);
      bits = view.getUint16(body + 14, true);
    } else if (id === 'data') {
      if (bits !== 16) throw new Error(`Unsupported WAV bit depth ${bits}`);
      const frames = Math.floor(size / (2 * channels));
      const data = new Float32Array(frames);
      for (let i = 0; i < frames; i++) data[i] = view.getInt16(body + i * 2 * channels, true) / 32768;
      return { rate, data };
    }
    offset = body + size + (size % 2);
  }
  throw new Error('WAV has no data chunk');
}

export function loadInstrument(inst: SampledInstrument): Promise<SampleSet> {
  const ready = sets.get(inst);
  if (ready) return Promise.resolve(ready);
  const inflight = pending.get(inst);
  if (inflight) return inflight;

  const job = (async () => {
    const entry = SAMPLE_MANIFEST[inst];
    const notes = new Map<number, Float32Array>();
    let peak = 0;
    await Promise.all(
      Object.entries(entry.notes).map(async ([midi, mod]) => {
        const { data } = parseWav(await loadAssetBytes(mod as number));
        notes.set(Number(midi), data);
        for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
      }),
    );
    // one gain for the whole instrument keeps its natural register balance
    const set: SampleSet = { rate: entry.rate, notes, keys: [...notes.keys()].sort((a, b) => a - b), gain: peak > 0 ? 0.62 / peak : 1 };
    sets.set(inst, set);
    pending.delete(inst);
    return set;
  })();
  job.catch(() => pending.delete(inst));
  pending.set(inst, job);
  return job;
}

export const isLoaded = (inst: SampledInstrument) => sets.has(inst);

/** Render one note from a loaded sample set at the given output rate (null if not loaded). */
export function renderSampledNote(inst: SampledInstrument, midi: number, outRate: number, maxSeconds: number): Float32Array | null {
  const set = sets.get(inst);
  if (!set) return null;
  let nearest = set.keys[0];
  for (const k of set.keys) if (Math.abs(k - midi) < Math.abs(nearest - midi)) nearest = k;
  const src = set.notes.get(nearest)!;
  const step = Math.pow(2, (midi - nearest) / 12) * (set.rate / outRate);
  const len = Math.min(Math.floor(maxSeconds * outRate), Math.floor((src.length - 1) / step));
  const out = new Float32Array(Math.max(len, 1));
  let pos = 0;
  for (let i = 0; i < len; i++) {
    const j = pos | 0;
    const f = pos - j;
    out[i] = (src[j] + (src[j + 1] - src[j]) * f) * set.gain;
    pos += step;
  }
  return out;
}
