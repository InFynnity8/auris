import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useColors } from '@/lib/theme';

/**
 * The Auris mark: an ear drawn as a spiral stroke ("auris" is Latin for ear)
 * above one octave of piano keys, with the E key lit orange.
 * Shapes mirror scripts/brand-svg.mjs, the source of the exported icons.
 */
export const EAR_OUTER = 'M 67 38 C 66 25 56 18 46 19 C 33 20 25 30 25 42 C 25 52 31 57 35 62 C 39 67 38 75 45 80 C 51 84 59 81 61 75';
export const EAR_INNER = 'M 56 42 C 56 34 50 30 45 31 C 39 32 36 37 36 42 C 36 48 41 50 44 53';

const KEY_W = 100 / 7;

export function LogoMark({ size = 40, rounded = true }: { size?: number; rounded?: boolean }) {
  const C = useColors();
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Auris logo">
      <Defs>
        <LinearGradient id="auris-bg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#232323" />
          <Stop offset="1" stopColor={C.ebony} />
        </LinearGradient>
        <ClipPath id="auris-clip">
          <Rect width="100" height="100" rx={rounded ? 24 : 0} />
        </ClipPath>
      </Defs>
      <G clipPath="url(#auris-clip)">
        <Rect width="100" height="100" fill="url(#auris-bg)" />
        {Array.from({ length: 7 }, (_, i) => (
          <Rect key={`w${i}`} x={i * KEY_W + 0.6} y={72} width={KEY_W - 1.2} height={28} fill={i === 2 ? C.accent : C.ivory} />
        ))}
        {[1, 2, 4, 5, 6].map((i) => (
          <Rect key={`b${i}`} x={i * KEY_W - 4.2} y={72} width={8.4} height={16.24} rx={1.2} fill={C.ebony} />
        ))}
      </G>
      <G transform="translate(8 -7.2) scale(0.8)">
        <Path d={EAR_OUTER} stroke={C.ivory} strokeWidth={8.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Path d={EAR_INNER} stroke={C.ivory} strokeWidth={8.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Circle cx="73" cy="55" r="5.5" fill={C.accent} />
        <Circle cx="82" cy="44" r="4" fill={C.accent} opacity={0.75} />
      </G>
    </Svg>
  );
}
