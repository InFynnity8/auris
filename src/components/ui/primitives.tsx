import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { BrandGradient, Font, Radius, Spacing, Tones, type Tone } from '@/constants/theme';
import { haptic } from '@/lib/haptics';

import { Gradient } from './gradient';
import { Text } from './text';
import { makeStyles, useColors } from '@/lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 20, color }: { name: string; size?: number; color?: string }) {
  const C = useColors();
  return <Ionicons name={name as IconName} size={size} color={color ?? C.text} />;
}

/* ------------------------------------------------------------------ */

export function Card({ children, style, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; padded?: boolean }) {
  const styles = useStyles();
  return <View style={[styles.card, padded && styles.cardPad, style]}>{children}</View>;
}

/* ------------------------------------------------------------------ */

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  icon?: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'success' | 'danger';
  size?: 'md' | 'lg';
  loading?: boolean;
  /** Fill + ink for primary buttons; defaults to the orange brand tone. */
  tone?: Pick<Tone, 'gradient' | 'ink'>;
  style?: StyleProp<ViewStyle>;
};

export function Button({ title, icon, variant = 'primary', size = 'md', loading, tone = Tones.orange, style, onPress, disabled, ...rest }: ButtonProps) {
  const C = useColors();
  const styles = useStyles();
  const height = size === 'lg' ? 56 : 46;
  const ink = variant === 'primary' || variant === 'success' ? (variant === 'success' ? C.ebony : tone.ink) : variant === 'ghost' ? C.textDim : C.text;
  const content = (
    <View style={[styles.btnInner, { height }]}>
      {loading ? (
        <ActivityIndicator color={ink} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={18} color={ink} /> : null}
          <Text style={[styles.btnText, size === 'lg' && { fontSize: 16 }, { color: ink }]}>{title}</Text>
        </>
      )}
    </View>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled || loading}
      onPress={(e) => {
        haptic.tap();
        onPress?.(e);
      }}
      style={({ pressed }) => [styles.btn, { opacity: disabled ? 0.4 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}
      {...rest}>
      {variant === 'primary' ? (
        <Gradient colors={tone.gradient} angle={100} style={styles.btnFill}>
          {content}
        </Gradient>
      ) : (
        <View
          style={[
            styles.btnFill,
            variant === 'secondary' && { backgroundColor: C.surface2, borderWidth: 1, borderColor: C.borderStrong },
            variant === 'success' && { backgroundColor: C.success },
            variant === 'danger' && { backgroundColor: C.dangerSoft, borderWidth: 1, borderColor: C.danger },
          ]}>
          {content}
        </View>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label, size = 44, tint, bg }: { icon: string; onPress: () => void; label: string; size?: number; tint?: string; bg?: string }) {
  const C = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg ?? C.surface2, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 }]}>
      <Icon name={icon} size={size * 0.45} color={tint ?? C.text} />
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */

export function Chip({ label, color, bg, icon }: { label: string; color?: string; bg?: string; icon?: string }) {
  const C = useColors();
  const styles = useStyles();
  const ink = color ?? C.textDim;
  return (
    <View style={[styles.chip, { backgroundColor: bg ?? C.surface2 }]}>
      {icon ? <Icon name={icon} size={12} color={ink} /> : null}
      <Text variant="label" style={{ color: ink, fontSize: 12 }}>
        {label}
      </Text>
    </View>
  );
}

export function ProgressBar({ value, color, height = 6, track }: { value: number; color?: string; height?: number; track?: string }) {
  const C = useColors();
  const v = Math.max(0, Math.min(1, value));
  return (
    <View style={{ height, borderRadius: height, backgroundColor: track ?? C.surface3, overflow: 'hidden' }}>
      <View style={{ width: `${v * 100}%`, height: '100%', borderRadius: height, backgroundColor: color ?? C.accent }} />
    </View>
  );
}

export function ProgressRing({
  value,
  size = 120,
  stroke = 10,
  colors = BrandGradient,
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  colors?: readonly string[];
  children?: ReactNode;
}) {
  const C = useColors();
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  const id = `ring-${size}-${stroke}`;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            {colors.map((c, i) => (
              <Stop key={c + i} offset={`${(i / Math.max(1, colors.length - 1)) * 100}%`} stopColor={c} />
            ))}
          </LinearGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.surface3} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={`url(#${id})`}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circ} ${circ}`}
          strokeDashoffset={circ * (1 - v)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
}

export function Stars({ count, size = 14 }: { count: number; size?: number }) {
  const C = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 2 }} accessibilityLabel={`${count} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <Icon key={i} name={i < count ? 'star' : 'star-outline'} size={size} color={i < count ? C.gold : C.textMute} />
      ))}
    </View>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const C = useColors();
  const styles = useStyles();
  return (
    <View style={styles.sectionHeader}>
      <Text variant="heading">{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
          <Text variant="label" color={C.accent}>
            {action}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function IconTile({ icon, tone, size = 44 }: { icon: string; tone: Pick<Tone, 'gradient' | 'ink'>; size?: number }) {
  return (
    <Gradient colors={tone.gradient} style={{ width: size, height: size, borderRadius: size * 0.32, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={size * 0.48} color={tone.ink} />
    </Gradient>
  );
}

const useStyles = makeStyles((C) => ({
  card: { backgroundColor: C.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: C.border },
  cardPad: { padding: Spacing.three },
  btn: { borderRadius: Radius.pill, overflow: 'hidden' },
  btnFill: { borderRadius: Radius.pill },
  btnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two, paddingHorizontal: Spacing.four },
  btnText: { fontFamily: Font.bodySemi, fontSize: 15, color: C.text },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill, alignSelf: 'flex-start' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.two },
}));
