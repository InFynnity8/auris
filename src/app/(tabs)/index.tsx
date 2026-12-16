import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { LogoMark } from '@/components/brand/logo';
import { Screen } from '@/components/screen';
import { Gradient } from '@/components/ui/gradient';
import { Button, Card, Chip, Icon, IconButton, IconTile, ProgressRing, SectionHeader } from '@/components/ui/primitives';
import { Text } from '@/components/ui/text';
import { Radius, Spacing, Tones } from '@/constants/theme';
import { play } from '@/lib/audio/player';
import { CATEGORIES } from '@/lib/exercises/categories';
import { single } from '@/lib/exercises/playback';
import { GUIDES } from '@/lib/learn/guides';
import { pitchColor } from '@/lib/music/colors';
import { noteOfTheDay, recommend } from '@/lib/progress';
import { getState, streakOf, todayKey, useStore } from '@/lib/store';
import { makeStyles, useColors } from '@/lib/theme';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function TodayScreen() {
  const C = useColors();
  const styles = useStyles();
  const router = useRouter();
  const xpByDay = useStore((s) => s.xpByDay);
  const goal = useStore((s) => s.settings.dailyGoal);
  const instrument = useStore((s) => s.settings.instrument);
  useStore((s) => s.stars); // re-render when progress changes
  const today = xpByDay[todayKey()] ?? 0;
  const streak = streakOf(xpByDay);
  const rec = recommend(getState());
  const notd = pitchColor(noteOfTheDay());
  const inst = instrument === 'mix' ? 'piano' : instrument;
  const recCat = CATEGORIES.find((c) => c.id === rec.ex.category)!;

  return (
    <Screen
      header={
        <View style={styles.header}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginRight: Spacing.two }}>
            <LogoMark size={36} />
            <View style={{ flex: 1 }}>
              <Text variant="overline">{greeting()}</Text>
              <Text variant="heading" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                Ready to train your ear?
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: Spacing.two }}>
            <IconButton icon="stats-chart-outline" label="Progress" onPress={() => router.push('/progress')} />
            <IconButton icon="settings-outline" label="Settings" onPress={() => router.push('/settings')} />
          </View>
        </View>
      }>
      {/* Daily goal */}
      <Card style={styles.goalCard}>
        <ProgressRing value={today / goal} size={112} stroke={11}>
          <Text variant="title" style={{ fontSize: 26 }}>
            {today}
          </Text>
          <Text variant="caption">/ {goal} XP</Text>
        </ProgressRing>
        <View style={{ flex: 1, gap: Spacing.two }}>
          <Text variant="subheading">{today >= goal ? 'Daily goal complete 🎉' : 'Daily goal'}</Text>
          <Text variant="body" style={{ fontSize: 14 }}>
            {today >= goal ? 'Brilliant work. Extra practice still counts.' : `${goal - today} XP to go. Roughly ${Math.ceil((goal - today) / 10)} correct answers.`}
          </Text>
          <View style={{ flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' }}>
            <Chip icon="flame" label={`${streak} day${streak === 1 ? '' : 's'}`} color={C.warning} bg="rgba(251,191,36,0.12)" />
          </View>
        </View>
      </Card>

      {/* Recommended */}
      <Pressable testID="recommended" onPress={() => router.push({ pathname: '/session/[id]', params: { id: rec.ex.id, level: String(rec.level) } })}>
        <Gradient colors={recCat.gradient} style={styles.hero}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text variant="overline" color={recCat.inkDim}>
              Up next for you
            </Text>
            <Text variant="title" color={recCat.ink}>
              {rec.ex.title}
            </Text>
            <Text variant="bodyStrong" color={recCat.ink}>
              Level {rec.level + 1} · {rec.ex.levels[rec.level].name}
            </Text>
            <Text variant="caption" color={recCat.inkDim}>
              {rec.reason}
            </Text>
          </View>
          <View style={[styles.heroPlay, { backgroundColor: recCat.ink }]}>
            <Icon name="play" size={26} color={recCat.gradient[1]} />
          </View>
        </Gradient>
      </Pressable>

      {/* Note of the day */}
      <Card style={[styles.notd, { borderColor: notd.soft, backgroundColor: C.surface }]}>
        <Pressable
          accessibilityLabel={`Play note of the day, ${notd.name}`}
          onPress={() => play({ instrument: inst, events: [3, 4, 5].map((o, i) => ({ midi: 12 * (o + 1) + notd.pc, start: i * 0.9, dur: 1.2 })) })}
          style={[styles.notdSwatch, { backgroundColor: notd.color }]}>
          <Text variant="title" color={C.ebony}>
            {notd.name}
          </Text>
        </Pressable>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="overline">Note of the day</Text>
          <Text variant="subheading">
            {notd.name}: {notd.character.toLowerCase()}
          </Text>
          <Text variant="caption">Tap to hear it in three octaves. Hum it through the day, then test yourself.</Text>
        </View>
        <IconButton icon="volume-high" label="Play note" onPress={() => play(single(60 + notd.pc, inst, 1.6))} />
      </Card>

      {/* Categories */}
      <View>
        <SectionHeader title="Train" action="See all" onAction={() => router.push('/train')} />
        <View style={styles.grid}>
          {CATEGORIES.map((c) => (
            <Pressable
              key={c.id}
              style={({ pressed }) => [styles.catCard, pressed && { opacity: 0.8 }]}
              onPress={() => router.push({ pathname: '/train', params: { cat: c.id } })}
              accessibilityRole="button"
              accessibilityLabel={c.title}>
              <IconTile icon={c.icon} tone={c} size={40} />
              <Text variant="subheading" style={{ marginTop: Spacing.two }}>
                {c.title}
              </Text>
              <Text variant="caption">{c.blurb}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Learn */}
      <View>
        <SectionHeader title="Learn the method" action="Library" onAction={() => router.push('/learn')} />
        <View style={{ gap: Spacing.two }}>
          {GUIDES.slice(0, 2).map((g) => (
            <Pressable key={g.slug} onPress={() => router.push({ pathname: '/guide/[slug]', params: { slug: g.slug } })}>
              <Card style={styles.guideRow}>
                <IconTile icon={g.icon} tone={Tones[g.tone]} size={40} />
                <View style={{ flex: 1 }}>
                  <Text variant="subheading">{g.title}</Text>
                  <Text variant="caption">
                    {g.minutes} min read · {g.subtitle}
                  </Text>
                </View>
                <Icon name="chevron-forward" color={C.textMute} />
              </Card>
            </Pressable>
          ))}
        </View>
      </View>
      <Button title="Browse all exercises" variant="secondary" icon="grid-outline" onPress={() => router.push('/train')} />
    </Screen>
  );
}

const useStyles = makeStyles((C) => ({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  goalCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four, padding: Spacing.four },
  hero: { borderRadius: Radius.xl, padding: Spacing.four, flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 150 },
  heroPlay: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  notd: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  notdSwatch: { width: 64, height: 64, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  catCard: { flexGrow: 1, flexBasis: '45%', backgroundColor: C.surface, borderRadius: Radius.lg, padding: Spacing.three, borderWidth: 1, borderColor: C.border },
  guideRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
}));
