/**
 * Web audio output: render → AudioBuffer → Web Audio API (sample-accurate, no files).
 */
import { playbackDuration, renderPlayback, SAMPLE_RATE, type Playback } from './synth';
import { recordPlayback } from './debug';

let ctx: AudioContext | null = null;
let current: AudioBufferSourceNode | null = null;

function getCtx() {
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new Ctor();
  }
  return ctx;
}

export async function play(pb: Playback): Promise<void> {
  recordPlayback(pb);
  const c = getCtx();
  if (c.state === 'suspended') {
    try {
      await c.resume();
    } catch {
      // autoplay policy: will resume on next user gesture
    }
  }
  stop();
  const samples = renderPlayback(pb);
  const buffer = c.createBuffer(1, samples.length, SAMPLE_RATE);
  buffer.getChannelData(0).set(samples);
  const src = c.createBufferSource();
  src.buffer = buffer;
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

export function warmUp() {
  if (typeof window !== 'undefined') getCtx();
}
