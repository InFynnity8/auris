import { View, type ViewProps, type ViewStyle } from 'react-native';

export type GradientProps = ViewProps & { colors: readonly string[]; angle?: number };

/** Web: react-native-web passes CSS background-image straight through to the DOM. */
export function Gradient({ colors, angle = 135, style, ...rest }: GradientProps) {
  const bg = { backgroundImage: `linear-gradient(${angle}deg, ${colors.join(', ')})` } as unknown as ViewStyle;
  return <View style={[bg, style]} {...rest} />;
}
