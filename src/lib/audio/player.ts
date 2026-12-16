/**
 * Native audio output: render → WAV in the cache dir → expo-audio player.
 */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { File, Paths } from 'expo-file-system';

import { encodeWav, playbackDuration, renderPlayback, type Playback } from './synth';
import { recordPlayback } from './debug';

let player: AudioPlayer | null = null;
let modeSet = false;
let counter = 0;

async function ensurePlayer() {
  if (!modeSet) {
    modeSet = true;
    try {
      await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' });
    } catch {
      // non-fatal: playback still works with the default mode
    }
  }
  if (!player) player = createAudioPlayer(null);
  return player;
}

/** Plays a playback, replacing anything currently playing. Resolves when it should have finished. */
export async function play(pb: Playback): Promise<void> {
  recordPlayback(pb);
  const p = await ensurePlayer();
  const wav = encodeWav(renderPlayback(pb));
  // rotate file names so the native player never serves a stale cached buffer
  const file = new File(Paths.cache, `auris-${counter++ % 6}.wav`);
  if (file.exists) file.delete();
  file.create();
  file.writeSync(wav);
  p.replace({ uri: file.uri });
  p.play();
  const ms = playbackDuration(pb) * 1000;
  await new Promise((r) => setTimeout(r, ms));
}

export function stop() {
  try {
    player?.pause();
  } catch {
    // ignore
  }
}

/** Warm up the synth so the first question plays instantly. */
export function warmUp() {
  void ensurePlayer();
}
