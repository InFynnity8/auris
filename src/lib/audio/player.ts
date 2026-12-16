/**
 * Native audio output.
 *  - play(): renders a whole question into one WAV in the cache dir and plays it
 *    on a dedicated player (sample-accurate timing for chords and melodies).
 *  - playNote(): low-latency, polyphonic single notes for the playable piano, using
 *    a round-robin pool of players and per-note WAVs cached on disk.
 */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { File, Paths } from 'expo-file-system';

import { recordPlayback } from './debug';
import { isSampled, loadInstrument } from './sampler';
import { encodeWav, getReverb, playbackDuration, renderPlayback, type Instrument, type Playback } from './synth';

let player: AudioPlayer | null = null;
let modeSet = false;
let counter = 0;

async function ensureMode() {
  if (modeSet) return;
  modeSet = true;
  try {
    await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' });
  } catch {
    // non-fatal: playback still works with the default mode
  }
}

export async function prepareInstrument(inst: Instrument) {
  if (isSampled(inst)) await loadInstrument(inst).catch(() => {});
}

/** Plays a playback, replacing anything currently playing. Resolves when it should have finished. */
export async function play(pb: Playback): Promise<void> {
  recordPlayback(pb);
  await ensureMode();
  await prepareInstrument(pb.instrument ?? 'piano');
  if (!player) player = createAudioPlayer(null);
  const wav = encodeWav(renderPlayback(pb));
  // rotate file names so the native player never serves a stale cached buffer
  const file = new File(Paths.cache, `auris-${counter++ % 6}.wav`);
  if (file.exists) file.delete();
  file.create();
  file.writeSync(wav);
  player.replace({ uri: file.uri });
  player.play();
  await new Promise((r) => setTimeout(r, playbackDuration(pb) * 1000));
}

export function stop() {
  try {
    player?.pause();
  } catch {
    // ignore
  }
}

/* ------------------------------------------------------------------ */
/* Polyphonic note playback for the piano                              */
/* ------------------------------------------------------------------ */

const POOL_SIZE = 8;
const pool: AudioPlayer[] = [];
let poolIndex = 0;
const noteFiles = new Map<string, string>();

function noteUri(midi: number, inst: Instrument): string {
  // reverb is part of the key so a room change never reuses a stale file
  const key = `${inst}-${getReverb()}-${midi}`;
  const cached = noteFiles.get(key);
  if (cached) return cached;
  const file = new File(Paths.cache, `auris-note-${key}.wav`);
  if (file.exists) file.delete();
  file.create();
  file.writeSync(encodeWav(renderPlayback({ instrument: inst, events: [{ midi, start: 0, dur: 2.6 }] })));
  noteFiles.set(key, file.uri);
  return file.uri;
}

export async function playNote(midi: number, inst: Instrument) {
  await ensureMode();
  await prepareInstrument(inst);
  if (pool.length < POOL_SIZE) pool.push(createAudioPlayer(null));
  const p = pool[poolIndex++ % pool.length];
  p.replace({ uri: noteUri(midi, inst) });
  p.play();
}

/** Invalidate cached piano notes (e.g. after changing reverb). */
export function clearNoteFiles() {
  noteFiles.clear();
}

export function warmUp(inst: Instrument = 'piano') {
  void ensureMode();
  void prepareInstrument(inst);
}
