import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { type Tone } from '@/constants/theme';

import { Gradient } from './ui/gradient';
import { Icon } from './ui/primitives';
import { makeStyles } from '@/lib/theme';

/** The big "listen" button: pulses while sound is playing. */
export function ListenOrb({ playing, onPress, tone, size = 150 }: { playing: boolean; onPress: () => void; tone: Pick<Tone, 'gradient' | 'ink'>; size?: number }) {
  const styles = useStyles();
  const colors = tone.gradient;
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (playing) {
      pulse.value = 0;
      pulse.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) }), -1, false);
    } else {
      cancelAnimation(pulse);
      pulse.value = withTiming(0, { duration: 200 });
    }
  }, [playing, pulse]);

  const ring1 = useAnimatedStyle(() => ({ opacity: (1 - pulse.value) * 0.5, transform: [{ scale: 1 + pulse.value * 0.45 }] }));
  const ring2 = useAnimatedStyle(() => {
    const p = (pulse.value + 0.5) % 1;
    return { opacity: playing ? (1 - p) * 0.35 : 0, transform: [{ scale: 1 + p * 0.45 }] };
  });

  return (
    <View style={{ width: size * 1.5, height: size * 1.5, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[styles.ring, { width: size, height: size, borderRadius: size / 2, borderColor: colors[0] }, ring1]} />
      <Animated.View style={[styles.ring, { width: size, height: size, borderRadius: size / 2, borderColor: colors[colors.length - 1] }, ring2]} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={playing ? 'Playing' : 'Play sound'}
        testID="listen-orb"
        onPress={onPress}
        style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.96 : 1 }] })}>
        <Gradient colors={colors} style={[styles.orb, { width: size, height: size, borderRadius: size / 2 }]}>
          <View style={[styles.inner, { width: size * 0.72, height: size * 0.72, borderRadius: size }]}>
            <Icon name={playing ? 'pulse' : 'play'} size={size * 0.3} color={tone.ink} />
          </View>
        </Gradient>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((C) => ({
  ring: { position: 'absolute', borderWidth: 2 },
  orb: { alignItems: 'center', justifyContent: 'center', shadowColor: C.accent, shadowOpacity: 0.5, shadowRadius: 30, shadowOffset: { width: 0, height: 10 } },
  inner: { backgroundColor: 'rgba(0,0,0,0.1)', alignItems: 'center', justifyContent: 'center' },
}));
