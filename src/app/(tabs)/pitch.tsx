import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { ColorWheel } from '@/components/color-wheel';
import { Screen } from '@/components/screen';
import { Gradient } from '@/components/ui/gradient';
import { Button, Card, Chip, Icon, ProgressBar, SectionHeader } from '@/components/ui/primitives';
import { Text } from '@/components/ui/text';
import { Radius, Spacing, Tones } from '@/constants/theme';
import { play } from '@/lib/audio/player';
import type { Instrument } from '@/lib/audio/synth';
import { single } from '@/lib/exercises/playback';
import { PITCH_COLORS, pitchColor } from '@/lib/music/colors';
import { noteOfTheDay } from '@/lib/progress';
import { accuracy, useStore } from '@/lib/store';
import { makeStyles, useColors } from '@/lib/theme';

const STAGES = [
  { title: 'Listen', desc: 'Get to know each colour in the wheel, no pressure.' },
  { title: 'Two colours', desc: 'Pitch Colors level 1–2 at ≥85%.' },
  { title: 'White keys', desc: 'All seven natural notes across octaves.' },
  { title: 'All twelve', desc: 'The full chromatic spectrum, any timbre.' },
];

export default function PitchLab() {
  const C = useColors();
  const styles = useStyles();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [sel, setSel] = useState<number | null>(noteOfTheDay());
  const setting = useStore((s) => s.settings.instrument);
  const stats = useStore((s) => s.items['pitch-colors']);
  const stars = useStore((s) => s.stars['pitch-colors']);
  const inst: Instrument = setting === 'mix' ? 'piano' : setting;
  const wheel = Math.min(width - 48, 340);

  const hear = (p: number) => {
    setSel(p);
    play(single(60 + p, inst, 1.8));
  };
  const octaves = (p: number) => play({ instrument: inst, events: [2, 3, 4, 5, 6].map((o, i) => ({ midi: 12 * (o + 1) + p, start: i * 0.7, dur: 1 })) });

  const stage = !stars ? 0 : (stars[5] ?? 0) >= 1 ? 3 : (stars[3] ?? 0) >= 1 ? 2 : (stars[1] ?? 0) >= 1 ? 1 : 0;
  const c = sel != null ? pitchColor(sel) : null;

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <Text variant="title">Pitch Lab</Text>
        <Text variant="body">Absolute pitch training: learn each note as a colour with its own identity. Tap the wheel to listen.</Text>
      </View>

      <View style={{ alignItems: 'center' }}>
        <ColorWheel size={wheel} selected={sel} onSelect={hear} />
      </View>

      {c ? (
        <Card style={{ gap: Spacing.two, borderColor: c.color }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.three }}>
            <View style={[styles.swatch, { backgroundColor: c.color }]} />
            <View style={{ flex: 1 }}>
              <Text variant="heading">{c.name}</Text>
              <Text variant="caption">{c.character}</Text>
            </View>
            {sel === noteOfTheDay() ? <Chip label="Note of the day" icon="sunny" color={C.warning} bg="rgba(251,191,36,0.12)" /> : null}
          </View>
          <Text variant="body">Imagery: {c.imagery}. Listen for the note’s quality, not how high or low it is.</Text>
          <View style={{ flexDirection: 'row', gap: Spacing.two }}>
            <Button title="Play" icon="play" variant="secondary" style={{ flex: 1 }} onPress={() => hear(c.pc)} />
            <Button title="All octaves" icon="layers-outline" variant="secondary" style={{ flex: 1 }} onPress={() => octaves(c.pc)} />
          </View>
        </Card>
      ) : null}

      <View style={{ gap: Spacing.two }}>
        <SectionHeader title="Drills" />
        <Pressable testID="start-pitch-colors" onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: 'pitch-colors' } })}>
          <Gradient colors={Tones.orange.gradient} style={styles.drill}>
            <Icon name="color-palette" size={28} color={C.ebony} />
            <View style={{ flex: 1 }}>
              <Text variant="heading" color={C.ebony}>
                Pitch Colors
              </Text>
              <Text variant="caption" color="rgba(10,10,10,0.7)">
                Name single notes with no reference
              </Text>
            </View>
            <Icon name="chevron-forward" color={C.ebony} />
          </Gradient>
        </Pressable>
        <Pressable onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: 'chord-colors' } })}>
          <Gradient colors={Tones.ivory.gradient} style={styles.drill}>
            <Icon name="flag" size={28} color={C.ebony} />
            <View style={{ flex: 1 }}>
              <Text variant="heading" color={C.ebony}>
                Chord Colors
              </Text>
              <Text variant="caption" color="rgba(10,10,10,0.7)">
                The Eguchi approach: fixed chords, fixed colours
              </Text>
            </View>
            <Icon name="chevron-forward" color={C.ebony} />
          </Gradient>
        </Pressable>
      </View>

      <Card style={{ gap: Spacing.three }}>
        <Text variant="heading">Your absolute-pitch journey</Text>
        {STAGES.map((s, i) => (
          <View key={s.title} style={{ flexDirection: 'row', gap: Spacing.three, alignItems: 'center' }}>
            <View style={[styles.stageDot, i <= stage ? { backgroundColor: C.accent, borderColor: C.accent } : null]}>
              {i < stage ? <Icon name="checkmark" size={14} color={C.ebony} /> : <Text variant="label">{i + 1}</Text>}
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="subheading" color={i <= stage ? C.text : C.textDim}>
                {s.title}
              </Text>
              <Text variant="caption">{s.desc}</Text>
            </View>
          </View>
        ))}
      </Card>

      <Card style={{ gap: Spacing.two }}>
        <Text variant="heading">Note accuracy</Text>
        <Text variant="caption">From your Pitch Colors sessions</Text>
        {PITCH_COLORS.map((p) => {
          const s = stats?.[String(p.pc)];
          return (
            <View key={p.pc} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
              <View style={[styles.mini, { backgroundColor: p.color }]} />
              <Text variant="label" style={{ width: 30 }}>
                {p.name}
              </Text>
              <View style={{ flex: 1 }}>
                <ProgressBar value={accuracy(s)} color={p.color} />
              </View>
              <Text variant="caption" style={{ width: 54, textAlign: 'right' }}>
                {s ? `${Math.round(accuracy(s) * 100)}%` : 'n/a'}
              </Text>
            </View>
          );
        })}
      </Card>

      <Button title="Read: Perfect pitch & the method" variant="ghost" icon="book-outline" onPress={() => router.push({ pathname: '/guide/[slug]', params: { slug: 'perfect-pitch' } })} />
    </Screen>
  );
}

const useStyles = makeStyles((C) => ({
  swatch: { width: 48, height: 48, borderRadius: Radius.md },
  drill: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.four, borderRadius: Radius.lg },
  stageDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: C.borderStrong, alignItems: 'center', justifyContent: 'center' },
  mini: { width: 10, height: 10, borderRadius: 5 },
}));
