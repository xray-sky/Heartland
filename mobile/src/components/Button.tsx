import type { ReactNode } from 'react';
import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { PressableScale } from '@/components/PressableScale';
import { button, colors, fontSizes, fontWeights, fonts, radii } from '@/constants/theme';
import type { HapticKind } from '@/lib/haptics';

type Props = {
  label: string;
  onPress: () => void;
  // primary: maroon fill. secondary: white with a line border. cream: cream with a line border.
  variant?: 'primary' | 'secondary' | 'cream';
  // large: taller button used for screen-level actions.
  // xl: User Settings style, 57pt tall with a Young Serif label.
  size?: 'regular' | 'large' | 'xl';
  // For buttons that act as a choice (e.g. SegmentedToggle). Announced to screen readers.
  selected?: boolean;
  // Greyed out and not pressable, e.g. while a request is in flight.
  disabled?: boolean;
  // Haptic on press. Defaults to impact for primary buttons and selection for the others.
  haptic?: HapticKind;
  // Shown before the label (e.g. the heart on Found It). Not part of the accessible name.
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, variant = 'primary', size = 'regular', selected, disabled, haptic, icon, style }: Props) {
  const filled = variant === 'primary';

  return (
    <PressableScale
      haptic={haptic ?? (filled ? 'impact' : 'selection')}
      role="button"
      accessibilityLabel={label}
      accessibilityState={selected == null && disabled == null ? undefined : { selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'secondary' && styles.secondary,
        variant === 'cream' && styles.cream,
        size === 'large' && styles.large,
        size === 'xl' && styles.xl,
        icon != null && styles.withIcon,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}>
      {icon}
      <Text style={[styles.label, !filled && styles.outlinedLabel, size === 'xl' && styles.xlLabel]}>{label}</Text>
    </PressableScale>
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
  cream: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.cream,
  },
  large: {
    paddingVertical: button.paddingYLarge,
  },
  xl: {
    height: button.heightXl,
    paddingVertical: 0,
    borderRadius: radii.lg,
  },
  withIcon: {
    flexDirection: 'row',
    gap: button.iconGap,
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.45,
  },
  label: {
    fontSize: fontSizes.body,
    fontWeight: fontWeights.semibold,
    color: colors.white,
  },
  outlinedLabel: {
    color: colors.maroon,
  },
  xlLabel: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.settingsButton,
    fontWeight: undefined,
  },
});
