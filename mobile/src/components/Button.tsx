import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { button, colors, fontSizes, fontWeights, radii } from '@/constants/theme';

type Props = {
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

// Primary maroon button.
export function Button({ label, onPress, style }: Props) {
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, style]}>
      <Text style={styles.label}>{label}</Text>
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
  pressed: {
    opacity: 0.85,
  },
  label: {
    fontSize: fontSizes.body,
    fontWeight: fontWeights.semibold,
    color: colors.white,
  },
});
