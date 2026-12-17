import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Screen } from '@/components/screen';
import { TopBar } from '@/components/top-bar';
import { Gradient } from '@/components/ui/gradient';
import { Button, Card, Icon, ProgressBar, Stars } from '@/components/ui/primitives';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { exerciseById } from '@/lib/exercises/catalog';
import { categoryById } from '@/lib/exercises/categories';
import { guideBySlug } from '@/lib/learn/guides';
import { defaultLevel } from '@/lib/progress';
import { accuracy, getState, isLevelUnlocked, useStore } from '@/lib/store';
import { makeStyles, useColors } from '@/lib/theme';

export default function ExerciseScreen() {
  const C = useColors();
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const ex = exerciseById(id);
  const stars = useStore((s) => s.stars);
  const itemStats = useStore((s) => (ex ? s.items[ex.id] : undefined));
  const [level, setLevel] = useState(() => (ex ? defaultLevel(getState(), ex) : 0));

  if (!ex) return <Redirect href="/train" />;
  const cat = categoryById(ex.category);
  const guide = ex.guide ? guideBySlug(ex.guide) : undefined;
  const lvl = ex.levels[level];

  return (
    <Screen
      header={(scrolled) => <TopBar title={scrolled ? ex.title : ''} />}
      dockedFooter={
        <Button
          testID="start-session"
          title={`Start level ${level + 1}`}
          icon="play"
          size="lg"
          tone={cat}
          onPress={() => router.push({ pathname: '/session/[id]', params: { id: ex.id, level: String(level) } })}
        />
      }>
      <Gradient colors={cat.gradient} style={styles.hero}>
        <View style={styles.heroIcon}>
          <Icon name={ex.icon} size={30} color={cat.ink} />
        </View>
        <Text variant="overline" color={cat.inkDim}>
          {cat.title}
        </Text>
        <Text variant="title" color={cat.ink}>
          {ex.title}
        </Text>
        <Text variant="bodyStrong" color={cat.ink}>
          {ex.subtitle}
        </Text>
      </Gradient>

      <View style={{ gap: Spacing.two }}>
        <Text variant="heading">Levels</Text>
        {ex.levels.map((l, i) => {
          const unlocked = isLevelUnlocked(stars, ex.id, i);
          const active = i === level;
          return (
            <Pressable
              key={l.name}
              testID={`level-${i}`}
              disabled={!unlocked}
              onPress={() => setLevel(i)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active, disabled: !unlocked }}
              accessibilityLabel={`Level ${i + 1}: ${l.name}${unlocked ? '' : ', locked'}`}
              style={[styles.level, active && { borderColor: C.accent, backgroundColor: C.surface2 }, !unlocked && { opacity: 0.45 }]}>
              <View style={[styles.levelNum, active && { backgroundColor: C.accent }]}>
                {unlocked ? (
                  <Text variant="label" color={active ? C.ebony : C.text}>
                    {i + 1}
                  </Text>
                ) : (
                  <Icon name="lock-closed" size={14} color={C.textMute} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="subheading">{l.name}</Text>
                <Text variant="caption">{l.desc}</Text>
              </View>
              <Stars count={stars[ex.id]?.[i] ?? 0} />
            </Pressable>
          );
        })}
        <Text variant="caption" center>
          Score 70%+ to earn a star and unlock the next level. 85% for two stars, 95% for three.
        </Text>
      </View>

      <Card style={{ gap: Spacing.three }}>
        <Text variant="heading">Mastery · Level {level + 1}</Text>
        {lvl.items.map((item) => {
          const s = itemStats?.[item];
          const acc = accuracy(s);
          return (
            <View key={item} style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text variant="bodyStrong">{ex.itemLabel(item)}</Text>
                <Text variant="caption">{s ? `${Math.round(acc * 100)}% · ${s.n} tries` : 'New'}</Text>
              </View>
              <ProgressBar value={acc} color={acc >= 0.85 ? C.success : acc >= 0.6 ? C.warning : C.accent} />
            </View>
          );
        })}
      </Card>

      {guide ? (
        <Pressable onPress={() => router.push({ pathname: '/guide/[slug]', params: { slug: guide.slug } })}>
          <Card style={styles.guide}>
            <Icon name="book-outline" color={C.accent} />
            <View style={{ flex: 1 }}>
              <Text variant="caption">Theory guide</Text>
              <Text variant="bodyStrong">{guide.title}</Text>
            </View>
            <Icon name="chevron-forward" color={C.textMute} />
          </Card>
        </Pressable>
      ) : null}

    </Screen>
  );
}

const useStyles = makeStyles((C) => ({
  hero: { borderRadius: Radius.xl, padding: Spacing.four, gap: 6 },
  heroIcon: { width: 56, height: 56, borderRadius: 18, backgroundColor: 'rgba(10,10,10,0.12)', alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.two },
  level: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three, borderRadius: Radius.lg, backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.border },
  levelNum: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.surface3, alignItems: 'center', justifyContent: 'center' },
  guide: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
}));
