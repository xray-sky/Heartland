import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { button, colors, fontSizes, fontWeights, radii } from '@/constants/theme';

type Props = {
  label: string;
  onPress: () => void;
  // primary: maroon fill. secondary: white with a line border.
  variant?: 'primary' | 'secondary';
  // large: taller button used for screen-level actions.
  size?: 'regular' | 'large';
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, variant = 'primary', size = 'regular', style }: Props) {
  const secondary = variant === 'secondary';

  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondary,
        size === 'large' && styles.large,
        pressed && styles.pressed,
        style,
      ]}>
      <Text style={[styles.label, secondary && styles.secondaryLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: button.paddingX,
    paddingVertical: button.paddingY,
    borderRadius: radii.md,
    backgroundColor: colors.maroon,
  },
  secondary: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  large: {
    paddingVertical: button.paddingYLarge,
  },
  pressed: {
    opacity: 0.85,
  },
  label: {
    fontSize: fontSizes.body,
    fontWeight: fontWeights.semibold,
    color: colors.white,
  },
  secondaryLabel: {
    color: colors.maroon,
  },
});
