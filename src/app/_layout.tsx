import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { warmUp } from '@/lib/audio/player';
import { setReverb } from '@/lib/audio/synth';
import { configureNotifications, remindersSupported, scheduleReminders, useExactTiming } from '@/lib/reminders';
import { hydrate, todayKey, useStore } from '@/lib/store';
import { useColors } from '@/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
configureNotifications();

/** Keeps the scheduled practice reminders in step with the settings and today's progress. */
function useReminders(ready: boolean) {
  const enabled = useStore((s) => s.settings.reminders);
  const hour = useStore((s) => s.settings.reminderHour);
  const minute = useStore((s) => s.settings.reminderMinute);
  const practisedToday = useStore((s) => (s.xpByDay[todayKey()] ?? 0) >= s.settings.dailyGoal);
  // Alarms keep the precision they were scheduled with, so reschedule once exact timing is granted.
  const exact = useExactTiming();
  useEffect(() => {
    if (!ready) return;
    scheduleReminders({ enabled, hour, minute, practisedToday }).catch(() => {});
  }, [ready, enabled, hour, minute, practisedToday, exact]);
}

/** Opens the screen a tapped reminder points to, including when it cold-starts the app. */
function useNotificationTaps(ready: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!ready || !remindersSupported) return;
    let active = true;
    const open = (n: Notifications.Notification) => {
      const url = n.request.content.data?.url;
      if (typeof url === 'string') router.push(url as never);
    };
    Notifications.getLastNotificationResponseAsync().then((r) => {
      if (!active || !r) return;
      open(r.notification);
      Notifications.clearLastNotificationResponseAsync().catch(() => {});
    });
    const sub = Notifications.addNotificationResponseReceivedListener((r) => open(r.notification));
    return () => {
      active = false;
      sub.remove();
    };
  }, [ready, router]);
}

/** Keeps the audio engine in step with the saved sound settings. */
function useAudioSettings(ready: boolean) {
  const reverb = useStore((s) => s.settings.reverb);
  const instrument = useStore((s) => s.settings.instrument);
  useEffect(() => {
    setReverb(reverb);
  }, [reverb]);
  useEffect(() => {
    // decode the chosen instrument's samples in the background so the first question is instant
    if (ready) warmUp(instrument === 'mix' ? 'piano' : instrument);
  }, [ready, instrument]);
}

export default function RootLayout() {
  const C = useColors();
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
  });
  const [ready, setReady] = useState(false);
  useAudioSettings(ready);
  useReminders(ready);
  useNotificationTaps(ready);
  const base = C.scheme === 'light' ? DefaultTheme : DarkTheme;
  const navTheme = { ...base, colors: { ...base.colors, background: C.bg, card: C.bg, primary: C.accent, text: C.text, border: C.border } };

  useEffect(() => {
    hydrate().finally(() => setReady(true));
  }, []);

  const loaded = (fontsLoaded || !!fontError) && ready;
  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.bg }}>
      <ThemeProvider value={navTheme}>
        <StatusBar style={C.scheme === 'light' ? 'dark' : 'light'} />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
          <Stack.Screen name="exercise/[id]" />
          <Stack.Screen name="session/[id]" options={{ presentation: 'fullScreenModal', gestureEnabled: false, animation: 'slide_from_bottom' }} />
          <Stack.Screen name="guide/[slug]" />
          <Stack.Screen name="progress" />
          <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
