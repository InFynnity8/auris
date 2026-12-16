import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { todayKey } from '@/lib/store';

import { Text } from './ui/text';
import { makeStyles, useColors } from '@/lib/theme';

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/**
 * Single-series bar chart of XP over the last 7 days. One colour, no legend;
 * today's bar and the tapped bar are labelled directly.
 */
export function WeekChart({ xpByDay, goal }: { xpByDay: Record<string, number>; goal: number }) {
  const C = useColors();
  const styles = useStyles();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return { key: todayKey(d), label: DAYS[d.getDay()], xp: xpByDay[todayKey(d)] ?? 0 };
  });
  const [sel, setSel] = useState(6);
  const max = Math.max(goal, ...days.map((d) => d.xp), 1);
  const H = 120;
  const goalY = H - (goal / max) * H;

  return (
    <View accessibilityLabel={`XP over the last 7 days: ${days.map((d) => d.xp).join(', ')}`}>
      <View style={[styles.plot, { height: H }]}>
        <View style={[styles.goalLine, { top: goalY }]} />
        <Text variant="caption" style={[styles.goalLabel, { top: goalY - 16 }]}>
          goal {goal}
        </Text>
        {days.map((d, i) => {
          const h = Math.max(d.xp > 0 ? 6 : 2, (d.xp / max) * H);
          const active = i === sel;
          return (
            <Pressable key={d.key} style={styles.col} onPress={() => setSel(i)} accessibilityLabel={`${d.label}: ${d.xp} XP`} hitSlop={4}>
              {active ? (
                <Text variant="label" style={[styles.value, { bottom: h + 4 }]}>
                  {d.xp}
                </Text>
              ) : null}
              <View style={[styles.bar, { height: h, backgroundColor: d.xp > 0 ? C.accent : C.surface3, opacity: active || d.xp === 0 ? 1 : 0.75 }]} />
            </Pressable>
          );
        })}
      </View>
      <View style={styles.axis}>
        {days.map((d, i) => (
          <Text key={d.key} variant="caption" style={[styles.dayLabel, i === 6 && { color: C.text }]}>
            {i === 6 ? 'Today' : d.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles((C) => ({
  plot: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, borderBottomWidth: 1, borderBottomColor: C.border },
  col: { flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: '62%', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  value: { position: 'absolute', color: C.text },
  goalLine: { position: 'absolute', left: 0, right: 0, height: 1, borderTopWidth: 1, borderStyle: 'dashed', borderColor: C.textMute, opacity: 0.6 },
  goalLabel: { position: 'absolute', right: 0 },
  axis: { flexDirection: 'row', gap: 2, marginTop: 6 },
  dayLabel: { flex: 1, textAlign: 'center' },
}));
