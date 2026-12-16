import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Icon, IconTile, ProgressBar } from '@/components/ui/primitives';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { EXERCISES } from '@/lib/exercises/catalog';
import { CATEGORIES } from '@/lib/exercises/categories';
import type { CategoryId } from '@/lib/exercises/types';
import { exerciseProgress, highestUnlocked } from '@/lib/progress';
import { useStore } from '@/lib/store';
import { makeStyles, useColors } from '@/lib/theme';

export default function TrainScreen() {
  const C = useColors();
  const styles = useStyles();
  const router = useRouter();
  const params = useLocalSearchParams<{ cat?: CategoryId }>();
  const [filter, setFilter] = useState<CategoryId | 'all'>(params.cat ?? 'all');
  const [prevCat, setPrevCat] = useState(params.cat);
  const stars = useStore((s) => s.stars);

  // follow category links from other screens (adjusting state during render, per React docs)
  if (params.cat !== prevCat) {
    setPrevCat(params.cat);
    if (params.cat) setFilter(params.cat);
  }

  const cats = CATEGORIES.filter((c) => filter === 'all' || c.id === filter);

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <Text variant="title">Train</Text>
        <Text variant="body">{EXERCISES.length} exercises, each with progressive levels that unlock as you improve.</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.two }}>
        {[{ id: 'all' as const, title: 'All' }, ...CATEGORIES].map((c) => {
          const active = filter === c.id;
          return (
            <Pressable
              key={c.id}
              testID={`filter-${c.id}`}
              onPress={() => setFilter(c.id)}
              style={[styles.filter, active && { backgroundColor: C.text }]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}>
              <Text variant="label" color={active ? C.bg : C.textDim}>
                {c.title}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {cats.map((cat) => (
        <View key={cat.id} style={{ gap: Spacing.two }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
            <View style={[styles.dot, { backgroundColor: cat.color }]} />
            <Text variant="heading">{cat.title}</Text>
          </View>
          {EXERCISES.filter((e) => e.category === cat.id).map((ex) => {
            const p = exerciseProgress(stars, ex);
            const lvl = highestUnlocked(stars, ex);
            return (
              <Pressable
                key={ex.id}
                testID={`exercise-${ex.id}`}
                accessibilityRole="button"
                accessibilityLabel={ex.title}
                onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: ex.id } })}
                style={({ pressed }) => [styles.row, pressed && { backgroundColor: C.surface2 }]}>
                <IconTile icon={ex.icon} tone={cat} size={46} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text variant="subheading">{ex.title}</Text>
                  <Text variant="caption" numberOfLines={1}>
                    {ex.subtitle}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginTop: 2 }}>
                    <View style={{ flex: 1 }}>
                      <ProgressBar value={p.pct} color={cat.color} height={4} />
                    </View>
                    <Text variant="caption">
                      Lv {lvl + 1}/{ex.levels.length}
                    </Text>
                  </View>
                </View>
                <Icon name="chevron-forward" color={C.textMute} />
              </Pressable>
            );
          })}
        </View>
      ))}
    </Screen>
  );
}

const useStyles = makeStyles((C) => ({
  filter: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.pill, backgroundColor: C.surface2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three, backgroundColor: C.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: C.border },
}));
