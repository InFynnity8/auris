/**
 * MIDI-style note waterfalls drawn over a PianoKeyboard of the same range and width.
 *  - RisingNotes: free play. A bar grows from the key while held, then floats away.
 *  - FallingNotes: replay. Bars fall and land on their keys exactly as each note sounds.
 */
import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import type { NoteEvent } from '@/lib/audio/synth';
import { pitchColor } from '@/lib/music/colors';

import { layoutKeys, type KeyRect } from './layout';

function useKeyMap(low: number, high: number, width: number) {
  return useMemo(() => {
    const { keys, whites } = layoutKeys(low, high);
    const unit = width / whites;
    const map = new Map<number, KeyRect>(keys.map((k) => [k.midi, k]));
    return { map, unit };
  }, [low, high, width]);
}

/* ------------------------------------------------------------------ */
/* Rising (free play)                                                  */
/* ------------------------------------------------------------------ */

export type HeldNote = { id: number; midi: number; released: boolean };

/** Pixels per second the trail moves. */
const RISE_PPS = 150;

export function RisingNotes({ low, high, width, height, notes }: { low: number; high: number; width: number; height: number; notes: HeldNote[] }) {
  const { map, unit } = useKeyMap(low, high, width);
  return (
    <View style={{ height, width: '100%', overflow: 'hidden' }} pointerEvents="none">
      {width > 0 &&
        notes.map((n) => {
          const k = map.get(n.midi);
          if (!k) return null;
          return <RisingBar key={n.id} left={k.x * unit + 2} width={k.w * unit - 4} area={height} color={pitchColor(n.midi % 12).color} released={n.released} />;
        })}
    </View>
  );
}

function RisingBar({ left, width, area, color, released }: { left: number; width: number; area: number; color: string; released: boolean }) {
  const h = useSharedValue(6);
  const y = useSharedValue(0);

  useEffect(() => {
    h.value = withTiming(area, { duration: (area / RISE_PPS) * 1000, easing: Easing.linear });
  }, [h, area]);

  useEffect(() => {
    if (!released) return;
    cancelAnimation(h);
    const dist = area + h.value;
    y.value = withTiming(-dist, { duration: (dist / RISE_PPS) * 1000, easing: Easing.linear });
  }, [released, h, y, area]);

  const style = useAnimatedStyle(() => ({
    height: h.value,
    transform: [{ translateY: y.value }],
    // fully opaque until it has risen 30% of the way, gone by 120%
    opacity: Math.max(0, Math.min(1, 1 + (y.value + area * 0.3) / (area * 0.9))),
  }));

  return <Animated.View style={[{ position: 'absolute', bottom: 0, left, width, borderRadius: 5, backgroundColor: color }, style]} />;
}

/* ------------------------------------------------------------------ */
/* Falling (replay)                                                    */
/* ------------------------------------------------------------------ */

/**
 * `run` starts the fall each time it changes (0 = idle). Audio must be delayed
 * by `lead` seconds relative to `run` so notes land as they sound.
 */
export function FallingNotes({
  low,
  high,
  width,
  height,
  events,
  run,
  lead,
}: {
  low: number;
  high: number;
  width: number;
  height: number;
  events: NoteEvent[];
  run: number;
  lead: number;
}) {
  const { map, unit } = useKeyMap(low, high, width);
  const t = useSharedValue(-1000);
  const end = events.reduce((m, e) => Math.max(m, e.start + e.dur), 0);
  const pps = height / lead;

  useEffect(() => {
    if (!run) return;
    const total = lead + end + height / pps + 0.5;
    t.value = 0;
    t.value = withTiming(total, { duration: total * 1000, easing: Easing.linear });
    return () => cancelAnimation(t);
  }, [run, t, lead, end, height, pps]);

  return (
    <View style={{ height, width: '100%', overflow: 'hidden' }} pointerEvents="none">
      {width > 0 &&
        events.map((e, i) => {
          const k = map.get(e.midi);
          if (!k) return null;
          return <FallingBar key={i} t={t} left={k.x * unit + 1.5} width={k.w * unit - 3} start={e.start} len={Math.max(6, e.dur * pps - 3)} pps={pps} color={pitchColor(e.midi % 12).color} />;
        })}
    </View>
  );
}

function FallingBar({ t, left, width, start, len, pps, color }: { t: SharedValue<number>; left: number; width: number; start: number; len: number; pps: number; color: string }) {
  const style = useAnimatedStyle(() => ({
    // bottom edge reaches the keys (y = area height) at t = lead + start
    transform: [{ translateY: (t.value - start) * pps - len }],
  }));
  return <Animated.View style={[{ position: 'absolute', top: 0, left, width, height: len, borderRadius: 5, backgroundColor: color }, style]} />;
}
