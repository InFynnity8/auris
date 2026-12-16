import type { Playback } from './synth';

/**
 * Keeps a log of what was played so automated end-to-end tests can verify
 * that the sound matches the question. Only active in development builds.
 */
export function recordPlayback(pb: Playback) {
  if (!__DEV__) return;
  const g = globalThis as unknown as { __aurisPlays?: Playback[] };
  g.__aurisPlays = [...(g.__aurisPlays ?? []).slice(-49), pb];
}
