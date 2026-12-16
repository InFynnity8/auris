import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Font } from '@/constants/theme';
import { noteName } from '@/lib/music/theory';
import { pitchColor } from '@/lib/music/colors';
import { useColors } from '@/lib/theme';

import { layoutKeys } from './layout';

export type KeyboardProps = {
  low: number;
  high: number;
  height?: number;
  /** midi → colour: keys drawn as lit (the notes you heard, or are holding). */
  lit?: Record<number, string>;
  /** Thin pitch-colour strip on every key, so colours become part of the instrument. */
  colorStrip?: boolean;
  labels?: 'none' | 'c' | 'all';
  onNoteOn?: (midi: number) => void;
  onNoteOff?: (midi: number) => void;
  /** Width of the keyboard once laid out, for aligning a waterfall above it. */
  onWidth?: (width: number) => void;
  testID?: string;
};

const IVORY = '#F6F1E7';
const IVORY_PRESSED = '#E2DACB';
const EBONY = '#141414';
const EBONY_PRESSED = '#3A3A3A';

/** A playable, theme-independent piano keyboard: real ivory and ebony keys. */
export function PianoKeyboard({ low, high, height = 160, lit, colorStrip, labels = 'c', onNoteOn, onNoteOff, onWidth, testID }: KeyboardProps) {
  const C = useColors();
  const [width, setWidth] = useState(0);
  const [down, setDown] = useState<number | null>(null);
  const { keys, whites } = useMemo(() => layoutKeys(low, high), [low, high]);
  const unit = width / whites;
  const interactive = !!onNoteOn;

  const ordered = useMemo(() => [...keys.filter((k) => !k.black), ...keys.filter((k) => k.black)], [keys]);

  return (
    <View
      testID={testID}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        setWidth(w);
        onWidth?.(w);
      }}
      style={{ height, width: '100%', borderRadius: 10, overflow: 'hidden', backgroundColor: EBONY, borderWidth: 1, borderColor: C.borderStrong }}>
      {width > 0 &&
        ordered.map((k) => {
          const pcl = ((k.midi % 12) + 12) % 12;
          const hue = pitchColor(pcl).color;
          const on = lit?.[k.midi] ?? (down === k.midi ? hue : undefined);
          const pressed = down === k.midi;
          const label = labels === 'all' || (labels === 'c' && pcl === 0) ? noteName(k.midi, pcl === 0) : null;
          const keyH = k.black ? height * 0.62 : height;
          const bg = on ?? (k.black ? (pressed ? EBONY_PRESSED : EBONY) : pressed ? IVORY_PRESSED : IVORY);
          return (
            <Pressable
              key={k.midi}
              disabled={!interactive}
              accessibilityRole={interactive ? 'button' : undefined}
              accessibilityLabel={noteName(k.midi)}
              testID={testID ? `${testID}-key-${k.midi}` : undefined}
              onPressIn={() => {
                setDown(k.midi);
                onNoteOn?.(k.midi);
              }}
              onPressOut={() => {
                setDown((d) => (d === k.midi ? null : d));
                onNoteOff?.(k.midi);
              }}
              style={{
                position: 'absolute',
                left: k.x * unit + (k.black ? 0 : 0.5),
                width: k.w * unit - (k.black ? 0 : 1),
                top: 0,
                height: keyH,
                backgroundColor: bg,
                borderBottomLeftRadius: k.black ? 4 : 6,
                borderBottomRightRadius: k.black ? 4 : 6,
                zIndex: k.black ? 2 : 1,
                justifyContent: 'flex-end',
                alignItems: 'center',
                paddingBottom: k.black ? 6 : 8,
                // keys dip slightly when played
                transform: [{ translateY: pressed ? 1.5 : 0 }],
              }}>
              {colorStrip && !on ? (
                <View style={{ position: 'absolute', left: k.black ? 3 : 4, right: k.black ? 3 : 4, bottom: k.black ? 4 : 4, height: k.black ? 3 : 4, borderRadius: 2, backgroundColor: hue, opacity: k.black ? 0.9 : 0.85 }} />
              ) : null}
              {label ? (
                <Text style={{ fontFamily: Font.bodySemi, fontSize: unit < 24 ? 8 : 10, color: on || !k.black ? '#2A2622' : '#BDB6A9', marginBottom: colorStrip ? 6 : 0 }} numberOfLines={1}>
                  {label}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
    </View>
  );
}
