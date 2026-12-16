import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Card, Icon, IconButton, ProgressBar, SectionHeader } from '@/components/ui/primitives';
import { Text } from '@/components/ui/text';
import { WeekChart } from '@/components/week-chart';
import { Radius, Spacing } from '@/constants/theme';
import { EXERCISES } from '@/lib/exercises/catalog';
import { CATEGORIES } from '@/lib/exercises/categories';
import { exerciseProgress, topConfusions, weakSpots } from '@/lib/progress';
import { getState, streakOf, useStore } from '@/lib/store';
import { makeStyles, useColors } from '@/lib/theme';

function Stat({ label, value, icon, color }: { label: string; value: string; icon: string; color: string }) {
  const styles = useStyles();
  return (
    <Card style={styles.stat}>
      <Icon name={icon} size={18} color={color} />
      <Text variant="title" style={{ fontSize: 24 }}>
        {value}
      </Text>
      <Text variant="caption">{label}</Text>
    </Card>
  );
}

export default function ProgressScreen() {
  const C = useColors();
  const styles = useStyles();
  const router = useRouter();
  const xpByDay = useStore((s) => s.xpByDay);
  const totalXp = useStore((s) => s.totalXp);
  const answered = useStore((s) => s.answered);
  const correct = useStore((s) => s.correct);
  const sessions = useStore((s) => s.sessions);
  const goal = useStore((s) => s.settings.dailyGoal);
  const stars = useStore((s) => s.stars);
  useStore((s) => s.items);
  const state = getState();
  const weak = weakSpots(state);
  const conf = topConfusions(state);

  return (
    <Screen>
      <View style={styles.header}>
        <Text variant="title">Progress</Text>
        <IconButton icon="settings-outline" label="Settings" onPress={() => router.push('/settings')} />
      </View>

      <View style={styles.stats}>
        <Stat label="Day streak" value={String(streakOf(xpByDay))} icon="flame" color={C.warning} />
        <Stat label="Total XP" value={String(totalXp)} icon="flash" color={C.accent} />
        <Stat label="Accuracy" value={answered ? `${Math.round((correct / answered) * 100)}%` : 'n/a'} icon="checkmark-circle" color={C.success} />
        <Stat label="Sessions" value={String(sessions)} icon="time" color={C.accent2} />
      </View>

      <Card style={{ gap: Spacing.three }}>
        <Text variant="heading">This week</Text>
        <WeekChart xpByDay={xpByDay} goal={goal} />
      </Card>

      <View>
        <SectionHeader title="Skills" />
        <Card style={{ gap: Spacing.three }}>
          {CATEGORIES.map((cat) => {
            const exs = EXERCISES.filter((e) => e.category === cat.id);
            const pct = exs.reduce((a, e) => a + exerciseProgress(stars, e).pct, 0) / exs.length;
            return (
              <View key={cat.id} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text variant="bodyStrong">{cat.title}</Text>
                  <Text variant="caption">{Math.round(pct * 100)}% mastered</Text>
                </View>
                <ProgressBar value={pct} color={cat.color} />
              </View>
            );
          })}
        </Card>
      </View>

      <View>
        <SectionHeader title="Weak spots" />
        <Card style={{ gap: Spacing.two }}>
          {weak.length === 0 ? (
            <Text variant="body">Answer a few sessions and Auris will pinpoint the sounds you find hardest.</Text>
          ) : (
            weak.map((w) => {
              const ex = EXERCISES.find((e) => e.id === w.exerciseId)!;
              return (
                <Pressable key={w.exerciseId + w.item} onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: ex.id } })} style={styles.weakRow}>
                  <View style={{ flex: 1 }}>
                    <Text variant="bodyStrong">{w.label}</Text>
                    <Text variant="caption">
                      {ex.title} · {w.n} attempts
                    </Text>
                  </View>
                  <Text variant="label" color={w.acc < 0.6 ? C.danger : C.warning}>
                    {Math.round(w.acc * 100)}%
                  </Text>
                  <Icon name="chevron-forward" size={16} color={C.textMute} />
                </Pressable>
              );
            })
          )}
        </Card>
      </View>

      {conf.length ? (
        <View>
          <SectionHeader title="Often confused" />
          <Card style={{ gap: Spacing.two }}>
            {conf.map((c) => (
              <View key={c.exerciseId + c.a + c.b} style={styles.weakRow}>
                <Icon name="swap-horizontal" size={18} color={C.textDim} />
                <Text variant="bodyStrong" style={{ flex: 1 }}>
                  {c.label}
                </Text>
                <Text variant="caption">{c.count}×</Text>
              </View>
            ))}
            <Text variant="caption">Tip: after answering, tap both options to hear them side by side.</Text>
          </Card>
        </View>
      ) : null}
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  stat: { flexGrow: 1, flexBasis: '45%', gap: 4, borderRadius: Radius.lg },
  weakRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: 6 },
}));
