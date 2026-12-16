import { View, type ViewProps } from 'react-native';

export type GradientProps = ViewProps & { colors: readonly string[]; angle?: number };

/** Linear gradient background using React Native's native CSS gradient support. */
export function Gradient({ colors, angle = 135, style, ...rest }: GradientProps) {
  return (
    <View
      style={[{ experimental_backgroundImage: `linear-gradient(${angle}deg, ${colors.join(', ')})` }, style]}
      {...rest}
    />
  );
}
