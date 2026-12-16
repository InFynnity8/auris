import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { Screen } from '@/components/screen';
import { TopBar } from '@/components/top-bar';
import { Gradient } from '@/components/ui/gradient';
import { Button, Icon } from '@/components/ui/primitives';
import { Text } from '@/components/ui/text';
import { Font, Radius, Spacing, Tones } from '@/constants/theme';
import { play } from '@/lib/audio/player';
import { exerciseById } from '@/lib/exercises/catalog';
import { guideBySlug, type Block } from '@/lib/learn/guides';
import { makeStyles, useColors } from '@/lib/theme';

export default function GuideScreen() {
  const C = useColors();
  const styles = useStyles();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const guide = guideBySlug(slug);
  if (!guide) return <Redirect href="/learn" />;
  const t = Tones[guide.tone];

  return (
    <Screen header={(scrolled) => <TopBar title={scrolled ? guide.title : ''} />}>
      <Gradient colors={t.gradient} style={styles.hero}>
        <Icon name={guide.icon} size={30} color={t.ink} />
        <Text variant="overline" color={t.inkDim}>
          {guide.minutes} min read
        </Text>
        <Text variant="title" color={t.ink}>
          {guide.title}
        </Text>
        <Text variant="bodyStrong" color={t.ink}>
          {guide.subtitle}
        </Text>
      </Gradient>
      <View style={{ gap: Spacing.three }}>
        {guide.blocks.map((b, i) => (
          <BlockView key={i} block={b} index={i} />
        ))}
      </View>
      {guide.sources?.length ? (
        <View style={styles.sources}>
          <Text variant="overline">Sources</Text>
          {guide.sources.map((s) => (
            <Pressable key={s.url} onPress={() => Linking.openURL(s.url)} accessibilityRole="link">
              <Text variant="caption" color={C.accent}>
                {s.label}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

function ListenRow({ block, index }: { block: Extract<Block, { t: 'listen' }>; index: number }) {
  const C = useColors();
  const styles = useStyles();
  const [active, setActive] = useState(false);
  return (
    <Pressable
      testID={`listen-${index}`}
      accessibilityRole="button"
      accessibilityLabel={`Play ${block.label}`}
      onPress={async () => {
        setActive(true);
        await play(block.play());
        setActive(false);
      }}
      style={({ pressed }) => [styles.listen, pressed && { backgroundColor: C.surface2 }]}>
      <View style={[styles.playDot, { backgroundColor: block.color ?? C.accent }]}>
        <Icon name={active ? 'volume-high' : 'play'} size={16} color={C.ebony} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong">{block.label}</Text>
        {block.sub ? <Text variant="caption">{block.sub}</Text> : null}
      </View>
    </Pressable>
  );
}

function BlockView({ block, index }: { block: Block; index: number }) {
  const C = useColors();
  const styles = useStyles();
  const router = useRouter();
  switch (block.t) {
    case 'p':
      return <Text variant="body" style={styles.p}>{block.text}</Text>;
    case 'h':
      return (
        <Text variant="heading" style={{ marginTop: Spacing.two }}>
          {block.text}
        </Text>
      );
    case 'list':
      return (
        <View style={{ gap: Spacing.two }}>
          {block.items.map((it) => (
            <View key={it} style={{ flexDirection: 'row', gap: Spacing.two }}>
              <View style={styles.bullet} />
              <Text variant="body" style={[styles.p, { flex: 1 }]}>
                {it}
              </Text>
            </View>
          ))}
        </View>
      );
    case 'tip':
      return (
        <View style={styles.tip}>
          <Icon name="bulb" size={18} color={C.warning} />
          <Text variant="body" style={[styles.p, { flex: 1, color: C.text }]}>
            {block.text}
          </Text>
        </View>
      );
    case 'listen':
      return <ListenRow block={block} index={index} />;
    case 'table':
      return (
        <View style={styles.table}>
          <View style={[styles.tr, { backgroundColor: C.surface2 }]}>
            {block.head.map((h) => (
              <Text key={h} variant="label" style={styles.td}>
                {h}
              </Text>
            ))}
          </View>
          {block.rows.map((r, ri) => (
            <View key={ri} style={[styles.tr, ri % 2 ? { backgroundColor: C.bgRaised } : null]}>
              {r.map((cell, ci) => (
                <Text key={ci} variant={ci === 0 ? 'bodyStrong' : 'body'} style={[styles.td, { fontSize: 14 }]}>
                  {cell}
                </Text>
              ))}
            </View>
          ))}
        </View>
      );
    case 'cta': {
      const ex = exerciseById(block.exercise);
      if (!ex) return null;
      return <Button title={block.label} icon="play" onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: ex.id } })} />;
    }
  }
}

const useStyles = makeStyles((C) => ({
  hero: { borderRadius: Radius.xl, padding: Spacing.four, gap: 6 },
  p: { fontSize: 16, lineHeight: 26 },
  bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.accent, marginTop: 10 },
  tip: { flexDirection: 'row', gap: Spacing.two, padding: Spacing.three, borderRadius: Radius.md, backgroundColor: 'rgba(251,191,36,0.08)', borderWidth: 1, borderColor: 'rgba(251,191,36,0.25)' },
  listen: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three, borderRadius: Radius.md, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  playDot: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  table: { borderRadius: Radius.md, overflow: 'hidden', borderWidth: 1, borderColor: C.border },
  tr: { flexDirection: 'row' },
  td: { flex: 1, padding: 10, fontFamily: Font.body },
  sources: { gap: Spacing.two, paddingTop: Spacing.three, borderTopWidth: 1, borderTopColor: C.border },
}));
