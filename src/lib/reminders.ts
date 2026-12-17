/**
 * Daily practice reminders as local notifications (no server: the OS schedules them).
 *
 * Each reminder features that day's Note of the Day, so a repeating trigger with
 * fixed text won't do: we schedule the next DAYS_AHEAD days individually and
 * top the queue up whenever the app opens or the settings change.
 */
import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { pitchColor } from './music/colors';
import { noteOfTheDay } from './progress';

const CHANNEL = 'reminders';
const DAYS_AHEAD = 14;
export const REMINDER_URL = '/pitch';

export const remindersSupported = Platform.OS !== 'web';

/** Show reminders that arrive while the app is open as a quiet banner. */
export function configureNotifications() {
  if (!remindersSupported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** Returns whether reminders may be shown, asking the user if we still can. */
export async function ensurePermission(): Promise<boolean> {
  if (!remindersSupported) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/**
 * Android 12+ only fires notifications on the minute when the app may schedule exact
 * alarms; otherwise the OS batches them and they can arrive several minutes late.
 * Android 14+ denies this by default, so the user grants it under "Alarms & reminders".
 */
export async function hasExactTiming(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return (await Notifications.getExactAlarmPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Opens the system "Alarms & reminders" screen; resolves with the result when the user returns. */
export async function requestExactTiming(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return (await Notifications.requestExactAlarmPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Live exact-alarm access, re-checked whenever the app returns to the foreground. */
export function useExactTiming(): boolean | null {
  const [granted, setGranted] = useState<boolean | null>(Platform.OS === 'android' ? null : true);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    let active = true;
    const check = () => hasExactTiming().then((g) => active && setGranted(g));
    check();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && check());
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return granted;
}

/** The reminder for a given day: its Note of the Day, plus what to do with it. */
export function reminderContent(day: Date): { title: string; body: string } {
  const note = pitchColor(noteOfTheDay(day));
  return {
    title: `Note of the day: ${note.name}`,
    body: `${note.character}. Hum it, then test yourself in a few minutes of training.`,
  };
}

/** Upcoming reminder times: today (if still ahead and not yet done) and the following days. */
export function reminderDates(hour: number, minute: number, now = new Date(), skipToday = false): Date[] {
  const dates: Date[] = [];
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hour, minute, 0, 0);
    if (d.getTime() <= now.getTime()) continue;
    if (i === 0 && skipToday) continue;
    dates.push(d);
  }
  return dates;
}

/**
 * Replace all scheduled reminders. `practisedToday` skips today's reminder once
 * the daily goal is met, so it never nags someone who already trained.
 */
export async function scheduleReminders(opts: { enabled: boolean; hour: number; minute: number; practisedToday: boolean }) {
  if (!remindersSupported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!opts.enabled) return;
  const { granted } = await Notifications.getPermissionsAsync();
  if (!granted) return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Practice reminders',
      description: 'A daily nudge with the Note of the Day',
      // re-exported via `export *`, which import/namespace can't follow; it exists at runtime
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  for (const date of reminderDates(opts.hour, opts.minute, new Date(), opts.practisedToday)) {
    await Notifications.scheduleNotificationAsync({
      content: { ...reminderContent(date), data: { url: REMINDER_URL } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
    });
  }
}

/** "7:00 PM"-style label for a reminder time. */
export function formatTime(hour: number, minute: number): string {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}
