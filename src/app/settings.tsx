import Constants from 'expo-constants';
import { useState } from 'react';
import { Alert, Linking, Platform, Pressable, Switch, View } from 'react-native';

import { LogoMark } from '@/components/brand/logo';
import { Screen } from '@/components/screen';
import { TopBar } from '@/components/top-bar';
import { Button, Card, Icon, IconButton } from '@/components/ui/primitives';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { play } from '@/lib/audio/player';
import { INSTRUMENTS, REVERBS, setReverb, type Instrument } from '@/lib/audio/synth';
import { ensurePermission, formatTime, reminderContent, remindersSupported, requestExactTiming, useExactTiming } from '@/lib/reminders';
import { resetProgress, updateSettings, useStore, type Settings } from '@/lib/store';
import { makeStyles, useColors } from '@/lib/theme';

function Segment<T extends string | number>({
  value,
  options,
  onChange,
  suffix,
  label,
  testID,
}: {
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
  suffix?: string;
  label?: (v: T) => string;
  testID?: string;
}) {
  const C = useColors();
  const styles = useStyles();
  return (
    <View style={styles.segment} testID={testID}>
      {options.map((o) => (
        <Pressable
          key={o}
          testID={testID ? `${testID}-${o}` : undefined}
          onPress={() => onChange(o)}
          style={[styles.segItem, o === value && styles.segActive]}
          accessibilityRole="radio"
          accessibilityState={{ selected: o === value }}>
          <Text variant="label" color={o === value ? C.bg : C.textDim}>
            {label ? label(o) : o}
            {suffix}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function Toggle({ label, desc, value, onChange }: { label: string; desc: string; value: boolean; onChange: (v: boolean) => void }) {
  const C = useColors();
  const styles = useStyles();
  return (
    <View style={styles.toggle}>
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong">{label}</Text>
        <Text variant="caption">{desc}</Text>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.accent, false: C.surface3 }} thumbColor={C.ivory} accessibilityLabel={label} />
    </View>
  );
}

/** A short, musical audition: a spread Cmaj9 rolled, then held. */
function audition(instrument: Instrument) {
  const voicing = [48, 55, 64, 71, 74];
  play({ instrument, events: voicing.map((midi, k) => ({ midi, start: k * 0.09, dur: 1.6 })) });
}

const THEMES = ['system', 'light', 'dark'] as const;
const THEME_LABEL = { system: 'System', light: 'Light', dark: 'Dark' } as const;

export default function SettingsScreen() {
  const C = useColors();
  const styles = useStyles();
  const s = useStore((st) => st.settings);
  const [confirm, setConfirm] = useState(false);
  const exact = useExactTiming();
  const set = (p: Partial<Settings>) => updateSettings(p);
  const shiftTime = (delta: number) => {
    const total = (((s.reminderHour * 60 + s.reminderMinute + delta) % 1440) + 1440) % 1440;
    set({ reminderHour: Math.floor(total / 60), reminderMinute: total % 60 });
  };

  const reset = () => {
    if (Platform.OS === 'web') {
      if (!confirm) return setConfirm(true);
      resetProgress();
      setConfirm(false);
      return;
    }
    Alert.alert('Reset all progress?', 'Stars, statistics, XP and streak will be erased. Settings are kept.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: resetProgress },
    ]);
  };

  return (
    <Screen header={<TopBar title="Settings" icon="close" />}>

      <View style={{ gap: Spacing.two }}>
        <Text variant="overline">Appearance</Text>
        <Segment value={s.theme} options={THEMES} label={(v) => THEME_LABEL[v]} onChange={(v) => set({ theme: v })} testID="theme" />
      </View>

      <View style={{ gap: Spacing.two }}>
        <Text variant="overline">Sound</Text>
        <View style={styles.instGrid}>
          {[...INSTRUMENTS, { id: 'mix' as const, name: 'Mix', desc: 'Random per question: best for perfect pitch' }].map((i) => {
            const active = s.instrument === i.id;
            return (
              <Pressable
                key={i.id}
                testID={`instrument-${i.id}`}
                onPress={() => {
                  set({ instrument: i.id });
                  audition(i.id === 'mix' ? 'piano' : i.id);
                }}
                style={[styles.inst, active && { borderColor: C.accent, backgroundColor: C.surface2 }]}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text variant="subheading">{i.name}</Text>
                  {active ? <Icon name="checkmark-circle" size={18} color={C.accent} /> : null}
                </View>
                <Text variant="caption">{i.desc}</Text>
              </Pressable>
            );
          })}
        </View>
        <Card style={{ gap: Spacing.two }}>
          <View>
            <Text variant="bodyStrong">Room</Text>
            <Text variant="caption">Dry is most precise for pitch work; Hall is the most musical.</Text>
          </View>
          <Segment
            value={s.reverb}
            options={REVERBS.map((r) => r.id)}
            label={(v) => REVERBS.find((r) => r.id === v)!.name}
            onChange={(v) => {
              set({ reverb: v });
              setReverb(v);
              audition(s.instrument === 'mix' ? 'piano' : s.instrument);
            }}
            testID="reverb"
          />
        </Card>
      </View>

      {remindersSupported ? (
        <View style={{ gap: Spacing.two }}>
          <Text variant="overline">Reminders</Text>
          <Card style={{ gap: Spacing.three }}>
            <Toggle
              label="Daily practice reminder"
              desc="A nudge each day with the Note of the Day. Skipped once you've hit your daily goal."
              value={s.reminders}
              onChange={async (v) => {
                if (!v) return set({ reminders: false });
                if (await ensurePermission()) {
                  set({ reminders: true });
                  if (exact === false) {
                    Alert.alert(
                      'Remind you on the minute?',
                      'Android can deliver reminders a few minutes late. Allow Auris under "Alarms & reminders" so they arrive exactly on time.',
                      [
                        { text: 'Not now', style: 'cancel' },
                        { text: 'Allow', onPress: () => requestExactTiming() },
                      ],
                    );
                  }
                  return;
                }
                Alert.alert('Notifications are off', 'Allow notifications for Auris in your phone settings to get daily reminders.', [
                  { text: 'Not now', style: 'cancel' },
                  { text: 'Open settings', onPress: () => Linking.openSettings() },
                ]);
              }}
            />
            {s.reminders ? (
              <>
                <View style={styles.time}>
                  <IconButton icon="remove" label="Earlier" size={38} onPress={() => shiftTime(-30)} />
                  <Text variant="heading" testID="reminder-time" style={{ minWidth: 120, textAlign: 'center' }}>
                    {formatTime(s.reminderHour, s.reminderMinute)}
                  </Text>
                  <IconButton icon="add" label="Later" size={38} onPress={() => shiftTime(30)} />
                </View>
                <Text variant="caption" center>
                  Today: “{reminderContent(new Date()).title}”
                </Text>
                {exact === false ? (
                  <View style={{ gap: Spacing.two, marginTop: Spacing.two }}>
                    <Text variant="caption" center>
                      Without exact timing, Android may deliver reminders a few minutes late.
                    </Text>
                    <Button testID="exact-timing" title="Allow exact timing" icon="alarm-outline" variant="secondary" onPress={() => requestExactTiming()} />
                  </View>
                ) : null}
              </>
            ) : null}
          </Card>
        </View>
      ) : null}

      <View style={{ gap: Spacing.two }}>
        <Text variant="overline">Sessions</Text>
        <Card style={{ gap: Spacing.three }}>
          <View style={{ gap: Spacing.two }}>
            <Text variant="bodyStrong">Questions per session</Text>
            <Segment value={s.sessionLength} options={[10, 15, 20, 30]} onChange={(v) => set({ sessionLength: v })} testID="session-length" />
          </View>
          <View style={{ gap: Spacing.two }}>
            <Text variant="bodyStrong">Daily goal</Text>
            <Segment value={s.dailyGoal} options={[50, 100, 150, 250]} onChange={(v) => set({ dailyGoal: v })} suffix=" XP" />
          </View>
        </Card>
      </View>

      <View style={{ gap: Spacing.two }}>
        <Text variant="overline">Training</Text>
        <Card style={{ gap: Spacing.three }}>
          <Toggle label="Ear reset for perfect pitch" desc="Plays a quick random scatter before each Pitch/Chord Colors question so you can't compare with the last note." value={s.maskPitch} onChange={(v) => set({ maskPitch: v })} />
          <Toggle label="Show note names" desc="Turn off to answer Pitch Colors by colour alone (synaesthesia mode)." value={s.showNoteNames} onChange={(v) => set({ showNoteNames: v })} />
          <Toggle label="Auto-advance" desc="Move to the next question after a correct answer." value={s.autoAdvance} onChange={(v) => set({ autoAdvance: v })} />
          {Platform.OS !== 'web' ? <Toggle label="Haptics" desc="Vibration feedback on answers." value={s.haptics} onChange={(v) => set({ haptics: v })} /> : null}
        </Card>
      </View>

      <Button title={confirm ? 'Tap again to confirm reset' : 'Reset progress'} variant="danger" icon="trash-outline" onPress={reset} />

      <View style={styles.about}>
        <LogoMark size={44} />
        <Text variant="subheading">Auris</Text>
        <Text variant="caption">Version {Constants.expoConfig?.version ?? '1.0.0'}</Text>
      </View>

      <View style={{ gap: Spacing.two }}>
        <Text variant="overline">Sound credits</Text>
        <Card style={{ gap: Spacing.two }}>
          <Text variant="caption">
            Grand piano: Salamander Grand Piano V3 by Alexander Holm, licensed CC BY 3.0.
          </Text>
          <Text variant="caption">
            Electric piano, organ, strings and guitar: FluidR3 GM soundfont by Frank Wen, licensed CC BY 3.0 (via midi-js-soundfonts).
          </Text>
          <Text variant="caption">Samples are trimmed, resampled and mixed on-device; the Sine voice is synthesised.</Text>
          <Pressable onPress={() => Linking.openURL('https://creativecommons.org/licenses/by/3.0/')} accessibilityRole="link">
            <Text variant="label" color={C.accent}>
              View the CC BY 3.0 licence
            </Text>
          </Pressable>
        </Card>
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((C) => ({
  instGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  inst: { flexGrow: 1, flexBasis: '45%', padding: Spacing.three, borderRadius: Radius.lg, backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.border, gap: 4 },
  segment: { flexDirection: 'row', backgroundColor: C.surface2, borderRadius: Radius.pill, padding: 4 },
  segItem: { flex: 1, paddingVertical: 8, borderRadius: Radius.pill, alignItems: 'center' },
  segActive: { backgroundColor: C.text },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  time: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.three },
  about: { alignItems: 'center', gap: 6, paddingVertical: Spacing.four },
}));
