/**
 * Web audio output via the Web Audio API: sample-accurate, polyphonic, no files.
 */
import { recordPlayback } from './debug';
import { isSampled, loadInstrument } from './sampler';
import { getReverb, playbackDuration, renderPlayback, SAMPLE_RATE, type Instrument, type Playback } from './synth';

let ctx: AudioContext | null = null;
let current: AudioBufferSourceNode | null = null;
const noteBuffers = new Map<string, AudioBuffer>();

function getCtx() {
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new Ctor();
  }
  return ctx;
}

async function resume(c: AudioContext) {
  if (c.state === 'suspended') {
    try {
      await c.resume();
    } catch {
      // autoplay policy: resumes on the next user gesture
    }
  }
}

function toBuffer(c: AudioContext, samples: Float32Array) {
  const buffer = c.createBuffer(1, samples.length, SAMPLE_RATE);
  buffer.getChannelData(0).set(samples);
  return buffer;
}

export async function prepareInstrument(inst: Instrument) {
  if (isSampled(inst)) await loadInstrument(inst).catch(() => {});
}

export async function play(pb: Playback): Promise<void> {
  recordPlayback(pb);
  const c = getCtx();
  await resume(c);
  await prepareInstrument(pb.instrument ?? 'piano');
  stop();
  const src = c.createBufferSource();
  src.buffer = toBuffer(c, renderPlayback(pb));
  src.connect(c.destination);
  src.start();
  current = src;
  await new Promise((r) => setTimeout(r, playbackDuration(pb) * 1000));
}

export function stop() {
  try {
    current?.stop();
  } catch {
    // already stopped
  }
  current = null;
}

export async function playNote(midi: number, inst: Instrument) {
  const c = getCtx();
  await resume(c);
  await prepareInstrument(inst);
  const key = `${inst}-${getReverb()}-${midi}`;
  let buf = noteBuffers.get(key);
  if (!buf) {
    buf = toBuffer(c, renderPlayback({ instrument: inst, events: [{ midi, start: 0, dur: 2.6 }] }));
    noteBuffers.set(key, buf);
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  src.connect(c.destination);
  src.start();
}

export function clearNoteFiles() {
  noteBuffers.clear();
}

export function warmUp(inst: Instrument = 'piano') {
  if (typeof window !== 'undefined') getCtx();
  void prepareInstrument(inst);
}
