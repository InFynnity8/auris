import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { warmUp } from '@/lib/audio/player';
import { setReverb } from '@/lib/audio/synth';
import { hydrate, useStore } from '@/lib/store';
import { useColors } from '@/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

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
