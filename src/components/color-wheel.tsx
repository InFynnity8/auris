import { Pressable, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { Font } from '@/constants/theme';
import { pitchColor } from '@/lib/music/colors';
import { useColors } from '@/lib/theme';

const FIFTHS = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];

/**
 * The twelve pitch colours arranged on the circle of fifths. Tap a segment to hear it.
 */
export function ColorWheel({ size = 300, selected, onSelect }: { size?: number; selected?: number | null; onSelect: (pc: number) => void }) {
  const C = useColors();
  const cx = size / 2;
  const R = size / 2 - 4;
  const r = R * 0.52;
  const seg = (Math.PI * 2) / 12;

  const arc = (i: number, outer: number, inner: number) => {
    const a0 = -Math.PI / 2 + i * seg - seg / 2 + 0.012;
    const a1 = a0 + seg - 0.024;
    const p = (rad: number, a: number) => `${cx + rad * Math.cos(a)} ${cx + rad * Math.sin(a)}`;
    return `M ${p(outer, a0)} A ${outer} ${outer} 0 0 1 ${p(outer, a1)} L ${p(inner, a1)} A ${inner} ${inner} 0 0 0 ${p(inner, a0)} Z`;
  };

  // Hit-test by angle/radius: one responder for the whole wheel works identically on native and web.
  const onPress = (e: GestureResponderEvent) => {
    const x = e.nativeEvent.locationX - cx;
    const y = e.nativeEvent.locationY - cx;
    const dist = Math.hypot(x, y);
    if (dist < r * 0.6 || dist > R + 4) return;
    let a = Math.atan2(y, x) + Math.PI / 2 + seg / 2;
    a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    onSelect(FIFTHS[Math.floor(a / seg) % 12]);
  };

  return (
    <Pressable style={{ width: size, height: size }} onPress={onPress} accessibilityRole="button" accessibilityLabel="Pitch colour wheel. Tap a colour to hear its note." testID="color-wheel">
      <Svg width={size} height={size}>
        {FIFTHS.map((pcl, i) => {
          const c = pitchColor(pcl);
          const isSel = selected === pcl;
          const mid = -Math.PI / 2 + i * seg;
          const lr = (R + r) / 2;
          return (
            <G key={pcl}>
              <Path d={arc(i, isSel ? R : R - 8, r)} fill={c.color} opacity={selected == null || isSel ? 1 : 0.55} />
              <SvgText
                x={cx + lr * Math.cos(mid)}
                y={cx + lr * Math.sin(mid) + 6}
                fill={C.ebony}
                fontSize={size * 0.058}
                fontWeight="700"
                fontFamily={Font.display}
                textAnchor="middle">
                {c.name}
              </SvgText>
            </G>
          );
        })}
        <Circle cx={cx} cy={cx} r={r - 6} fill={selected != null ? pitchColor(selected).soft : C.surface} stroke={C.border} />
        <SvgText x={cx} y={cx + size * 0.05} fill={C.text} fontSize={size * 0.16} fontWeight="700" fontFamily={Font.display} textAnchor="middle">
          {selected != null ? pitchColor(selected).name : '♪'}
        </SvgText>
      </Svg>
    </Pressable>
  );
}
