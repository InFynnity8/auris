import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HeardKeyboard } from '@/components/piano/heard';
import { ListenOrb } from '@/components/listen-orb';
import { Button, Chip, Icon, IconButton, ProgressBar, ProgressRing, Stars } from '@/components/ui/primitives';
import { Text } from '@/components/ui/text';
import { Font, MaxContentWidth, Radius, Spacing, Tones } from '@/constants/theme';
import { play, stop, type PlayOptions } from '@/lib/audio/player';
import { INSTRUMENTS, type Instrument } from '@/lib/audio/synth';
import { exerciseById } from '@/lib/exercises/catalog';
import { categoryById } from '@/lib/exercises/categories';
import { concat } from '@/lib/exercises/playback';
import type { Option, Question } from '@/lib/exercises/types';
import { haptic } from '@/lib/haptics';
import { addPartialSession, adaptivePick, finishSession, getState, isLevelUnlocked, recordAnswer, useStore } from '@/lib/store';
import { makeStyles, useColors } from '@/lib/theme';

type Result = { correct: boolean; item: string; chosen: string };

export default function SessionScreen() {
  const params = useLocalSearchParams<{ id: string; level?: string; r?: string }>();
  const ex = exerciseById(params.id);
  if (!ex) return <Redirect href="/train" />;
  return <Session key={`${params.id}-${params.level}-${params.r ?? ''}`} exId={ex.id} level={Math.min(Number(params.level ?? 0) || 0, ex.levels.length - 1)} />;
}

function Session({ exId, level }: { exId: string; level: number }) {
  const C = useColors();
  const styles = useStyles();
  const ex = exerciseById(exId)!;
  const cat = categoryById(ex.category);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const settings = useStore((s) => s.settings);
  const total = settings.sessionLength;

  /** Builds a question; the previous answer is passed so the same item rarely repeats back-to-back. */
  const makeQuestion = useCallback(
    (prev?: Question): Question => {
      const s = getState().settings;
      const instrument: Instrument = s.instrument === 'mix' ? INSTRUMENTS[Math.floor(Math.random() * INSTRUMENTS.length)].id : s.instrument;
      const q = ex.generate(level, {
        instrument,
        maskPitch: s.maskPitch,
        pickItem: (items) => adaptivePick(ex.id, items, prev?.mode === 'single' ? prev.answer[0] : undefined),
      });
      if (__DEV__) (globalThis as unknown as { __aurisAnswer?: string[] }).__aurisAnswer = q.answer;
      return q;
    },
    [ex, level],
  );

  const [index, setIndex] = useState(0);
  const [q, setQ] = useState<Question>(() => makeQuestion());
  const [phase, setPhase] = useState<'question' | 'answered' | 'summary'>('question');
  const [picked, setPicked] = useState<string[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [xp, setXp] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [earnedStars, setEarnedStars] = useState(0);
  const askedAt = useRef(0);
  const playToken = useRef(0);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const heardY = useRef(0);

  // after answering, bring 'What you heard' into view above the feedback sheet
  useEffect(() => {
    if (phase !== 'answered') return;
    const t = setTimeout(() => scrollRef.current?.scrollTo({ y: Math.max(0, heardY.current - 12), animated: true }), 200);
    return () => clearTimeout(t);
  }, [phase]);

  const doPlay = useCallback(async (pb: Parameters<typeof play>[0], opts?: PlayOptions) => {
    const token = ++playToken.current;
    setPlaying(true);
    try {
      await play(pb, opts);
    } finally {
      if (token === playToken.current) setPlaying(false);
    }
  }, []);

  // autoplay each new question (with its key context the first time)
  useEffect(() => {
    if (phase !== 'question') return;
    const pb = q.context ? concat(q.context, q.playback, 0.7) : q.playback;
    const t = setTimeout(() => {
      doPlay(pb).then(() => {
        askedAt.current = Date.now();
      });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.key]);

  useEffect(() => () => stop(), []);

  const correctOverall = useMemo(() => {
    if (phase === 'question') return false;
    return q.answer.every((a, i) => picked[i] === a);
  }, [phase, picked, q.answer]);

  const evaluate = useCallback(
    (answers: string[]) => {
      const ms = Date.now() - askedAt.current;
      const slots = q.answer.map((a, i) => ({ item: a, chosen: answers[i], correct: a === answers[i] }));
      slots.forEach((s) => recordAnswer(ex.id, s.item, s.correct, ms, s.chosen));
      const allCorrect = slots.every((s) => s.correct);
      const gained = allCorrect ? 10 : q.mode === 'sequence' ? slots.filter((s) => s.correct).length * 2 : 0;
      setXp((x) => x + gained);
      setResults((r) => [...r, { correct: allCorrect, item: q.answer.join(' '), chosen: answers.join(' ') }]);
      setPhase('answered');
      if (allCorrect) haptic.success();
      else haptic.error();
    },
    [ex.id, q],
  );

  const onOption = (id: string) => {
    if (phase === 'answered') {
      const pb = q.hear?.(id);
      if (pb) doPlay(pb);
      return;
    }
    if (phase !== 'question') return;
    haptic.tap();
    if (q.mode === 'single') {
      setPicked([id]);
      evaluate([id]);
    } else {
      const next = [...picked, id];
      setPicked(next);
      const pb = q.hear?.(id);
      if (pb) doPlay(pb); // echo the chosen degree/chord so you can self-check while writing
      if (next.length === q.answer.length) evaluate(next);
    }
  };

  const next = useCallback(() => {
    stop();
    if (index + 1 >= total) {
      const correct = results.filter((r) => r.correct).length;
      setEarnedStars(finishSession(ex.id, level, correct, results.length, xp));
      setPhase('summary');
      return;
    }
    setIndex((i) => i + 1);
    setPicked([]);
    setPhase('question');
    setQ(makeQuestion(q));
  }, [index, total, results, ex.id, level, xp, makeQuestion, q]);

  // auto-advance after a correct answer (optional setting)
  useEffect(() => {
    if (phase !== 'answered' || !correctOverall || !settings.autoAdvance) return;
    const t = setTimeout(next, 1100);
    return () => clearTimeout(t);
  }, [phase, correctOverall, settings.autoAdvance, next]);

  const quit = () => {
    stop();
    if (phase !== 'summary') addPartialSession(results.filter((r) => r.correct).length, results.length, xp);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const replay = () => doPlay(q.playback);

  // keyboard shortcuts on web: 1–9 answer, space replays, enter continues
  useEffect(() => {
    if (Platform.OS !== 'web' || phase === 'summary') return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        e.preventDefault();
        replay();
      } else if (e.key === 'Enter' && phase === 'answered') {
        next();
      } else if (/^[1-9]$/.test(e.key)) {
        const opt = q.options[Number(e.key) - 1];
        if (opt) onOption(opt.id);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  if (phase === 'summary') {
    return <Summary exId={ex.id} level={level} results={results} xp={xp} stars={earnedStars} onClose={quit} />;
  }

  const cols = q.options.length <= 4 ? 2 : 3;
  const colorOnly = !settings.showNoteNames && q.options.every((o) => o.color);
  const progress = (index + (phase === 'answered' ? 1 : 0)) / total;
  const correctCount = results.filter((r) => r.correct).length;

  return (
    <View style={[styles.root, { paddingTop: insets.top + Spacing.two }]}>
      <View style={styles.column}>
        {/* header */}
        <View style={styles.header}>
          <IconButton icon="close" label="End session" onPress={quit} />
          <View style={{ flex: 1, gap: 6 }}>
            <ProgressBar value={progress} color={C.accent} height={8} />
            <Text variant="caption" center>
              {ex.title} · Level {level + 1} · {Math.min(index + 1, total)}/{total}
            </Text>
          </View>
          <Chip label={`${correctCount}`} icon="checkmark" color={C.success} bg={C.successSoft} />
        </View>
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + (phase === 'answered' ? 340 : 40) }]} showsVerticalScrollIndicator={false}>
        <View style={styles.column}>
          <View style={{ alignItems: 'center', gap: Spacing.two }}>
            <ListenOrb playing={playing} onPress={replay} tone={cat} size={132} />
            <Text variant="heading" center testID="prompt">
              {q.prompt}
            </Text>
            <View style={styles.tools}>
              <Button title="Replay" icon="refresh" variant="secondary" onPress={replay} testID="replay" />
              {q.reference ? <Button title={q.referenceLabel ?? 'Reference'} icon="musical-note" variant="secondary" onPress={() => doPlay(q.reference!)} /> : null}
            </View>
          </View>

          {q.mode === 'sequence' ? <Slots q={q} picked={picked} phase={phase} onUndo={() => setPicked((p) => p.slice(0, -1))} /> : null}

          {phase === 'answered' ? (
            <>
              <View style={{ width: '100%' }} onLayout={(e) => (heardY.current = e.nativeEvent.layout.y)}>
                <HeardKeyboard key={q.key} playback={q.playback} onPlay={doPlay} />
              </View>
              <Text variant="caption" center>
                Tap any answer to hear how it sounds
              </Text>
            </>
          ) : null}

          <View style={styles.grid}>
            {q.options.map((o, i) => (
              <OptionButton
                key={o.id}
                option={o}
                index={i}
                cols={cols}
                colorOnly={colorOnly}
                state={optionState(o.id, q, picked, phase)}
                onPress={() => onOption(o.id)}
              />
            ))}
          </View>
        </View>
      </ScrollView>

      {phase === 'answered' ? (
        <Animated.View entering={FadeInDown.duration(220)} style={[styles.feedback, { paddingBottom: insets.bottom + Spacing.three }, correctOverall ? styles.feedbackGood : styles.feedbackBad]}>
          <View style={styles.column}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }} testID={correctOverall ? 'feedback-correct' : 'feedback-wrong'}>
              <Icon name={correctOverall ? 'checkmark-circle' : 'close-circle'} size={26} color={correctOverall ? C.success : C.danger} />
              <Text variant="heading" color={correctOverall ? C.success : C.danger}>
                {correctOverall ? pickPraise() : 'Not quite'}
              </Text>
            </View>
            {!correctOverall && q.mode === 'single' ? (
              <Text variant="bodyStrong" style={{ marginTop: 4 }}>
                Answer: {q.options.find((o) => o.id === q.answer[0])?.label}
                {q.options.find((o) => o.id === q.answer[0])?.sub ? ` (${q.options.find((o) => o.id === q.answer[0])?.sub})` : ''}
              </Text>
            ) : null}
            <Text variant="body" style={{ marginTop: 4 }}>
              {q.explanation}
            </Text>
            <View style={{ flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.three }}>
              {q.reveal ? <Button title={q.revealLabel ?? 'Hear it'} icon="git-merge-outline" variant="secondary" style={{ flex: 1 }} onPress={() => doPlay(q.reveal!)} /> : null}
              <Button title={index + 1 >= total ? 'See results' : 'Continue'} icon="arrow-forward" style={{ flex: 1 }} tone={correctOverall ? { gradient: ['#6EE7A0', '#22C55E'], ink: C.ebony } : Tones.orange} onPress={next} testID="next-button" />
            </View>
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const PRAISE = ['Correct!', 'Nice ear!', 'Spot on!', 'Exactly!', 'Great!'];
const pickPraise = () => PRAISE[Math.floor(Math.random() * PRAISE.length)];

type OptState = 'idle' | 'correct' | 'wrong' | 'dim' | 'picked';

function optionState(id: string, q: Question, picked: string[], phase: string): OptState {
  if (phase === 'question') return q.mode === 'sequence' && picked.includes(id) ? 'picked' : 'idle';
  if (q.mode === 'single') {
    if (id === q.answer[0]) return 'correct';
    if (picked[0] === id) return 'wrong';
    return 'dim';
  }
  return 'idle';
}

function OptionButton({ option, state, onPress, cols, colorOnly, index }: { option: Option; state: OptState; onPress: () => void; cols: number; colorOnly: boolean; index: number }) {
  const C = useColors();
  const styles = useStyles();
  const border = state === 'correct' ? C.success : state === 'wrong' ? C.danger : state === 'picked' ? C.accent : C.border;
  const bg = state === 'correct' ? C.successSoft : state === 'wrong' ? C.dangerSoft : C.surface;
  return (
    <Pressable
      testID={`option-${option.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${option.label}${option.sub ? `, ${option.sub}` : ''}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        { flexBasis: cols === 2 ? '47%' : '30%', borderColor: border, backgroundColor: bg, opacity: state === 'dim' ? 0.55 : 1 },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      {option.color ? <View style={[styles.swatch, { backgroundColor: option.color }, colorOnly && { width: 40, height: 40, borderRadius: 20 }]} /> : null}
      {!colorOnly ? (
        <Text style={styles.optLabel} numberOfLines={1} adjustsFontSizeToFit>
          {option.label}
        </Text>
      ) : null}
      {option.sub && !colorOnly ? (
        <Text variant="caption" numberOfLines={1} center>
          {option.sub}
        </Text>
      ) : null}
      {Platform.OS === 'web' && index < 9 ? <Text style={styles.kbd}>{index + 1}</Text> : null}
    </Pressable>
  );
}

function Slots({ q, picked, phase, onUndo }: { q: Question; picked: string[]; phase: string; onUndo: () => void }) {
  const C = useColors();
  const styles = useStyles();
  const label = (id?: string) => q.options.find((o) => o.id === id)?.label ?? '';
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.slots}>
        {q.given?.map((g) => (
          <View key={`g-${g.id}`} style={[styles.slot, { backgroundColor: C.surface3 }]}>
            <Text style={styles.slotText}>{g.label}</Text>
            <Icon name="lock-closed" size={10} color={C.textMute} />
          </View>
        ))}
        {q.answer.map((a, i) => {
          const val = picked[i];
          const done = phase === 'answered';
          const ok = done && val === a;
          return (
            <View key={i} testID={`slot-${i}`} style={[styles.slot, val ? { borderColor: C.accent } : null, done && { borderColor: ok ? C.success : C.danger, backgroundColor: ok ? C.successSoft : C.dangerSoft }]}>
              <Text style={styles.slotText}>{val ? label(val) : '·'}</Text>
              {done && !ok ? (
                <Text variant="caption" color={C.success}>
                  {label(a)}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
      {phase === 'question' && picked.length > 0 ? (
        <Pressable onPress={onUndo} style={styles.undo} accessibilityRole="button" accessibilityLabel="Undo last">
          <Icon name="backspace-outline" size={16} color={C.textDim} />
          <Text variant="label" color={C.textDim}>
            Undo
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Summary({ exId, level, results, xp, stars, onClose }: { exId: string; level: number; results: Result[]; xp: number; stars: number; onClose: () => void }) {
  const C = useColors();
  const styles = useStyles();
  const ex = exerciseById(exId)!;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const correct = results.filter((r) => r.correct).length;
  const pct = results.length ? correct / results.length : 0;
  const allStars = useStore((s) => s.stars);
  const nextUnlocked = level + 1 < ex.levels.length && isLevelUnlocked(allStars, ex.id, level + 1);
  const misses = results.filter((r) => !r.correct);
  const missCounts = Object.entries(
    misses.reduce<Record<string, number>>((m, r) => {
      if (ex.levels[level].items.includes(r.item)) m[r.item] = (m[r.item] ?? 0) + 1;
      return m;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);

  const headline = pct >= 0.95 ? 'Outstanding!' : pct >= 0.85 ? 'Excellent work' : pct >= 0.7 ? 'Level passed' : 'Keep going';

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ paddingTop: insets.top + Spacing.five, paddingBottom: insets.bottom + Spacing.five, alignItems: 'center' }}>
      <Animated.View entering={FadeIn.duration(400)} style={[styles.column, { alignItems: 'center', gap: Spacing.four }]} testID="summary">
        <Text variant="overline">
          {ex.title} · Level {level + 1}
        </Text>
        <ProgressRing value={pct} size={180} stroke={14}>
          <Text style={{ fontFamily: Font.display, fontSize: 44, color: C.text }} testID="summary-score">
            {Math.round(pct * 100)}%
          </Text>
          <Text variant="caption">
            {correct}/{results.length} correct
          </Text>
        </ProgressRing>
        <Text variant="title" center>
          {headline}
        </Text>
        <Stars count={stars} size={30} />
        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          <Chip icon="flash" label={`+${xp} XP`} color={C.accent} bg={C.accentSoft} />
          {nextUnlocked && stars > 0 ? <Chip icon="lock-open" label={`Level ${level + 2} unlocked`} color={C.success} bg={C.successSoft} /> : null}
        </View>
        {pct < 0.7 ? (
          <Text variant="body" center>
            Score 70% to pass. Your weakest sounds will come up more often next time, and they will get easier.
          </Text>
        ) : null}

        {missCounts.length ? (
          <View style={[styles.missCard]}>
            <Text variant="subheading">Practise these</Text>
            {missCounts.slice(0, 5).map(([item, n]) => (
              <View key={item} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text variant="bodyStrong">{ex.itemLabel(item)}</Text>
                <Text variant="caption">missed {n}×</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={{ width: '100%', gap: Spacing.two }}>
          {nextUnlocked && stars > 0 ? (
            <Button title={`Start level ${level + 2}`} icon="arrow-forward" size="lg" onPress={() => router.replace({ pathname: '/session/[id]', params: { id: ex.id, level: String(level + 1) } })} />
          ) : null}
          <Button title="Practise again" icon="refresh" size="lg" variant={nextUnlocked && stars > 0 ? 'secondary' : 'primary'} onPress={() => router.replace({ pathname: '/session/[id]', params: { id: ex.id, level: String(level), r: String(Date.now()) } })} testID="again" />
          <Button title="Done" variant="ghost" onPress={onClose} testID="done" />
        </View>
      </Animated.View>
    </ScrollView>
  );
}

const useStyles = makeStyles((C) => ({
  root: { flex: 1, backgroundColor: C.bg },
  column: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: Spacing.three, gap: Spacing.three },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  scroll: { paddingTop: Spacing.two },
  tools: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, justifyContent: 'center' },
  option: { flexGrow: 1, minHeight: 72, borderRadius: Radius.lg, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingVertical: Spacing.two, paddingHorizontal: Spacing.two, gap: 2 },
  optLabel: { fontFamily: Font.display, fontSize: 19, color: C.text },
  swatch: { width: 18, height: 18, borderRadius: 9, marginBottom: 2 },
  kbd: { position: 'absolute', top: 6, right: 8, fontSize: 10, color: C.textMute, fontFamily: Font.bodyMedium },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, justifyContent: 'center' },
  slot: { minWidth: 58, height: 58, paddingHorizontal: 8, borderRadius: Radius.md, borderWidth: 1.5, borderColor: C.borderStrong, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  slotText: { fontFamily: Font.display, fontSize: 18, color: C.text },
  undo: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', padding: 6 },
  feedback: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: Spacing.three, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, borderTopWidth: 1 },
  // opaque: the sheet floats over the options
  feedbackGood: { backgroundColor: C.scheme === 'light' ? '#E9F6EE' : '#0D1F1A', borderColor: C.success },
  feedbackBad: { backgroundColor: C.scheme === 'light' ? '#FBEDEC' : '#22111A', borderColor: C.danger },
  missCard: { width: '100%', backgroundColor: C.surface, borderRadius: Radius.lg, padding: Spacing.three, gap: Spacing.two, borderWidth: 1, borderColor: C.border },
}));
