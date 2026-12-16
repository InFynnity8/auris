import { Text as RNText, type TextProps } from 'react-native';

import { Font } from '@/constants/theme';
import { makeStyles } from '@/lib/theme';

type Variant = 'hero' | 'title' | 'heading' | 'subheading' | 'body' | 'bodyStrong' | 'label' | 'caption' | 'overline';

export type AppTextProps = TextProps & { variant?: Variant; color?: string; center?: boolean };

export function Text({ variant = 'body', color, center, style, ...rest }: AppTextProps) {
  const styles = useStyles();
  return (
    <RNText
      style={[styles.base, styles[variant], color ? { color } : null, center && styles.center, style]}
      {...rest}
    />
  );
}

const useStyles = makeStyles((C) => ({
  base: { color: C.text, fontFamily: Font.body },
  center: { textAlign: 'center' },
  hero: { fontFamily: Font.display, fontSize: 38, lineHeight: 42, letterSpacing: -1 },
  title: { fontFamily: Font.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.6 },
  heading: { fontFamily: Font.displayMedium, fontSize: 20, lineHeight: 26, letterSpacing: -0.3 },
  subheading: { fontFamily: Font.bodySemi, fontSize: 16, lineHeight: 22 },
  body: { fontSize: 15, lineHeight: 23, color: C.textDim },
  bodyStrong: { fontFamily: Font.bodyMedium, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: Font.bodySemi, fontSize: 13, lineHeight: 18 },
  caption: { fontSize: 12, lineHeight: 16, color: C.textMute },
  overline: { fontFamily: Font.bodySemi, fontSize: 11, lineHeight: 14, letterSpacing: 1.4, textTransform: 'uppercase', color: C.textMute },
}));
