import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/primitives';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import type { PlayOptions } from '@/lib/audio/player';
import type { Playback } from '@/lib/audio/synth';
import { shift } from '@/lib/exercises/playback';
import { pitchColor } from '@/lib/music/colors';
import { makeStyles } from '@/lib/theme';

import { PianoKeyboard } from './keyboard';
import { rangeFor } from './layout';
import { FallingNotes } from './waterfall';

/** Seconds a note takes to fall onto its key. */
const LEAD = 1.4;

/**
 * "What you heard": the answer's notes lit on a keyboard in their pitch colours,
 * plus a replay where they fall onto the keys in time with the sound.
 */
export function HeardKeyboard({ playback, onPlay }: { playback: Playback; onPlay: (pb: Playback, opts: PlayOptions) => void }) {
  const styles = useStyles();
  const events = playback.events;
  const { low, high } = useMemo(() => rangeFor(events.map((e) => e.midi)), [events]);
  const [width, setWidth] = useState(0);
  const [run, setRun] = useState(0);
  const [active, setActive] = useState<Record<number, string> | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const all = useMemo(() => Object.fromEntries(events.map((e) => [e.midi, pitchColor(e.midi % 12).color])), [events]);

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  const watch = () => {
    clear();
    setActive({});
    // the audio gets a silent lead-in so the bars have time to fall
    onPlay(
      { ...playback, events: shift(events, LEAD) },
      {
        onStart: () => {
          setRun((r) => r + 1);
          const counts: Record<number, number> = {};
          const at = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
          for (const e of events) {
            at((LEAD + e.start) * 1000, () => {
              counts[e.midi] = (counts[e.midi] ?? 0) + 1;
              setActive((a) => ({ ...a, [e.midi]: all[e.midi] }));
            });
            at((LEAD + e.start + e.dur) * 1000, () => {
              counts[e.midi] -= 1;
              if (counts[e.midi] <= 0)
                setActive((a) => {
                  const next = { ...a };
                  delete next[e.midi];
                  return next;
                });
            });
          }
          const end = Math.max(...events.map((e) => e.start + e.dur));
          at((LEAD + end + 0.6) * 1000, () => setActive(null));
        },
      },
    );
  };

  return (
    <View style={styles.card} testID="heard-keyboard">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="overline">What you heard</Text>
        <Button title="Watch it" icon="play" variant="ghost" onPress={watch} testID="watch-it" />
      </View>
      <View>
        <FallingNotes low={low} high={high} width={width} height={96} events={events} run={run} lead={LEAD} />
        {run === 0 ? (
          <View style={styles.hint} pointerEvents="none">
            <Text variant="caption" center>
              Tap Watch it to see each note land on its key as it sounds.
            </Text>
          </View>
        ) : null}
      </View>
      <PianoKeyboard low={low} high={high} height={92} lit={active ?? all} labels="c" onWidth={setWidth} />
    </View>
  );
}

const useStyles = makeStyles((C) => ({
  hint: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.four },
  card: { width: '100%', gap: Spacing.two, padding: Spacing.three, borderRadius: Radius.lg, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
}));
