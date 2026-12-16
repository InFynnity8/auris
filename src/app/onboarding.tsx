import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogoMark } from '@/components/brand/logo';
import { Button, Icon } from '@/components/ui/primitives';
import { Text } from '@/components/ui/text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { play, warmUp } from '@/lib/audio/player';
import { PITCH_COLORS } from '@/lib/music/colors';
import { completeOnboarding } from '@/lib/store';
import { makeStyles, useColors } from '@/lib/theme';

const GOALS = [
  { xp: 50, title: 'Casual', desc: '5 min a day' },
  { xp: 100, title: 'Regular', desc: '10 min a day' },
  { xp: 150, title: 'Serious', desc: '15 min a day' },
  { xp: 250, title: 'Intense', desc: '25+ min a day' },
];

export default function Onboarding() {
  const C = useColors();
  const styles = useStyles();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState(100);

  const finish = () => {
    completeOnboarding({ dailyGoal: goal });
    router.replace('/');
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + Spacing.five, paddingBottom: insets.bottom + Spacing.four }]}>
      <View style={styles.column}>
        <View style={styles.dots}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.dot, i === step && { backgroundColor: C.accent, width: 22 }]} />
          ))}
        </View>

        <Animated.View key={step} entering={FadeInRight.duration(300)} style={{ flex: 1, justifyContent: 'center', gap: Spacing.four }}>
          {step === 0 ? (
            <>
              <View style={{ alignItems: 'center' }}>
                <LogoMark size={112} />
              </View>
              <Text variant="hero" center>
                Train your ear{'\n'}like a pro
              </Text>
              <Text variant="body" center>
                Intervals, chords, scales, melodies and progressions, plus a dedicated perfect-pitch lab. Every sound is generated live, in every key.
              </Text>
            </>
          ) : step === 1 ? (
            <>
              <View style={styles.palette}>
                {PITCH_COLORS.map((p) => (
                  <Pressable key={p.pc} onPress={() => play({ instrument: 'piano', events: [{ midi: 60 + p.pc, start: 0, dur: 1.2 }] })} style={[styles.chip, { backgroundColor: p.color }]} accessibilityLabel={`Play ${p.name}`}>
                    <Text variant="label" color={C.ebony}>
                      {p.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Text variant="title" center>
                Hear notes as colours
              </Text>
              <Text variant="body" center>
                Each of the twelve notes has its own colour and character. Tap one to hear it. Pitch Colors teaches you to recognise them with no reference at all: absolute pitch.
              </Text>
            </>
          ) : (
            <>
              <Text variant="title" center>
                Set a daily goal
              </Text>
              <Text variant="body" center>
                Short, daily sessions build your ear fastest. You can change this anytime.
              </Text>
              <View style={{ gap: Spacing.two }}>
                {GOALS.map((g) => (
                  <Pressable key={g.xp} testID={`goal-${g.xp}`} onPress={() => setGoal(g.xp)} style={[styles.goal, goal === g.xp && { borderColor: C.accent, backgroundColor: C.surface2 }]} accessibilityRole="radio" accessibilityState={{ selected: goal === g.xp }}>
                    <View style={{ flex: 1 }}>
                      <Text variant="subheading">{g.title}</Text>
                      <Text variant="caption">{g.desc}</Text>
                    </View>
                    <Text variant="label" color={C.textDim}>
                      {g.xp} XP
                    </Text>
                    <Icon name={goal === g.xp ? 'radio-button-on' : 'radio-button-off'} color={goal === g.xp ? C.accent : C.textMute} />
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </Animated.View>

        <Button
          testID="onboarding-next"
          title={step < 2 ? 'Continue' : 'Start training'}
          size="lg"
          icon={step < 2 ? 'arrow-forward' : 'sparkles'}
          onPress={() => {
            warmUp();
            if (step < 2) setStep(step + 1);
            else finish();
          }}
        />
        {step < 2 ? <Button title="Skip" variant="ghost" onPress={finish} /> : null}
      </View>
    </View>
  );
}

const useStyles = makeStyles((C) => ({
  root: { flex: 1, backgroundColor: C.bg },
  column: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: Spacing.four, gap: Spacing.three },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.surface3 },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, justifyContent: 'center' },
  chip: { width: 64, height: 64, borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center' },
  goal: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three, borderRadius: Radius.lg, backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.border },
}));
