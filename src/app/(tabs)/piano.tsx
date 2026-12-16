import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

import { PianoKeyboard } from '@/components/piano/keyboard';
import { RisingNotes, type HeldNote } from '@/components/piano/waterfall';
import { Screen } from '@/components/screen';
import { Icon, IconButton } from '@/components/ui/primitives';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { playNote, prewarmNotes, type Voice } from '@/lib/audio/player';
import { INSTRUMENTS, type Instrument } from '@/lib/audio/synth';
import { pitchColor } from '@/lib/music/colors';
import { describeInterval, noteName } from '@/lib/music/theory';
import { useStore } from '@/lib/store';
import { makeStyles, useColors } from '@/lib/theme';

const MAX_TRAIL = 40;

function ToggleChip({ label, icon, on, onPress, testID }: { label: string; icon: string; on: boolean; onPress: () => void; testID?: string }) {
  const C = useColors();
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} testID={testID} accessibilityRole="switch" accessibilityState={{ checked: on }} style={[styles.chip, on && { backgroundColor: C.text, borderColor: C.text }]}>
      <Icon name={icon} size={14} color={on ? C.bg : C.textDim} />
      <Text variant="label" color={on ? C.bg : C.textDim}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function PianoScreen() {
  const C = useColors();
  const styles = useStyles();
  const { width, height } = useWindowDimensions();
  const setting = useStore((s) => s.settings.instrument);
  const [inst, setInst] = useState<Instrument>(setting === 'mix' ? 'piano' : setting);
  const [colors, setColors] = useState(true);
  const [names, setNames] = useState(false);
  const [sustain, setSustain] = useState(true);
  // wide screens get three octaves, phones two; `base` is the lowest C
  const octaves = width >= 700 ? 3 : 2;
  const [base, setBase] = useState(48);
  const low = base;
  const high = base + octaves * 12 - 1;

  const [trail, setTrail] = useState<HeldNote[]>([]);
  const [last, setLast] = useState<{ note: number; prev: number | null } | null>(null);
  const [kbWidth, setKbWidth] = useState(0);
  const [areaH, setAreaH] = useState(0);
  const seq = useRef(0);
  const held = useRef(new Map<number, { id: number; voice: Promise<Voice> }>());

  // pre-render every visible key so even the first tap is instant
  useEffect(() => {
    let cancelled = false;
    const midis = Array.from({ length: high - low + 1 }, (_, i) => low + i);
    prewarmNotes(midis, inst, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [inst, low, high]);

  const noteOn = (midi: number) => {
    const id = ++seq.current;
    held.current.set(midi, { id, voice: playNote(midi, inst) });
    setTrail((t) => [...t.slice(-MAX_TRAIL + 1), { id, midi, released: false }]);
    setLast((l) => ({ note: midi, prev: l?.note ?? null }));
  };

  const noteOff = (midi: number) => {
    const h = held.current.get(midi);
    if (!h) return;
    held.current.delete(midi);
    if (!sustain) h.voice.then((v) => v.release());
    setTrail((t) => t.map((n) => (n.id === h.id ? { ...n, released: true } : n)));
    // drop the bar once it has floated off the top
    setTimeout(() => setTrail((t) => t.filter((n) => n.id !== h.id)), 4500);
  };

  const pc = last ? pitchColor(last.note % 12) : null;
  const kbHeight = Math.min(190, Math.max(140, height * 0.22));

  return (
    <Screen scroll={false} bottomInset={Spacing.three} contentStyle={{ gap: Spacing.three }}>
      <View style={{ gap: 4 }}>
        <Text variant="title">Piano</Text>
        <Text variant="body">Play freely. Every note rises in its own colour, so your eyes learn what your ears hear.</Text>
      </View>

      <View style={[styles.readout, pc && { borderColor: pc.color }]} testID="piano-readout">
        {last && pc ? (
          <>
            <View style={[styles.swatch, { backgroundColor: pc.color }]}>
              <Text variant="heading" color={C.ebony}>
                {noteName(last.note, false)}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="subheading" numberOfLines={1}>
                {noteName(last.note)} · {pc.character}
              </Text>
              <Text variant="caption" numberOfLines={1}>
                {last.prev != null ? `${describeInterval(last.prev, last.note)} from ${noteName(last.prev)}` : pc.imagery}
              </Text>
            </View>
          </>
        ) : (
          <Text variant="caption">Tap a key. The note, its colour and the interval from your last note appear here.</Text>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.two }} style={{ flexGrow: 0 }}>
        {INSTRUMENTS.map((i) => (
          <Pressable
            key={i.id}
            testID={`piano-inst-${i.id}`}
            onPress={() => setInst(i.id)}
            accessibilityRole="radio"
            accessibilityState={{ selected: inst === i.id }}
            style={[styles.chip, inst === i.id && { backgroundColor: C.accentSoft, borderColor: C.accent }]}>
            <Text variant="label" color={inst === i.id ? C.accent : C.textDim}>
              {i.name}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.controls}>
        <ToggleChip label="Colours" icon="color-palette-outline" on={colors} onPress={() => setColors((v) => !v)} testID="piano-colors" />
        <ToggleChip label="Names" icon="text-outline" on={names} onPress={() => setNames((v) => !v)} testID="piano-names" />
        <ToggleChip label="Sustain" icon="infinite-outline" on={sustain} onPress={() => setSustain((v) => !v)} testID="piano-sustain" />
      </View>

      <View style={{ flex: 1, minHeight: 80 }} onLayout={(e) => setAreaH(e.nativeEvent.layout.height)}>
        {areaH > 0 ? <RisingNotes low={low} high={high} width={kbWidth} height={areaH} notes={trail} /> : null}
        <View style={styles.octave}>
          <IconButton icon="chevron-back" label="Octave down" size={34} onPress={() => setBase((b) => Math.max(24, b - 12))} />
          <Text variant="label" style={{ minWidth: 64, textAlign: 'center' }} testID="piano-range">
            {noteName(low)}–{noteName(high)}
          </Text>
          <IconButton icon="chevron-forward" label="Octave up" size={34} onPress={() => setBase((b) => Math.min(96 - octaves * 12, b + 12))} />
        </View>
      </View>

      <PianoKeyboard
        low={low}
        high={high}
        height={kbHeight}
        colorStrip={colors}
        labels={names ? 'all' : 'c'}
        onNoteOn={noteOn}
        onNoteOff={noteOff}
        onWidth={setKbWidth}
        testID="piano"
      />
    </Screen>
  );
}

const useStyles = makeStyles((C) => ({
  readout: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 72, padding: Spacing.three, borderRadius: Radius.lg, backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.border },
  swatch: { width: 48, height: 48, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.pill, backgroundColor: C.surface2, borderWidth: 1, borderColor: C.border },
  controls: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  octave: { position: 'absolute', top: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 4 },
}));
