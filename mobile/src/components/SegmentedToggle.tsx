import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Button } from '@/components/Button';
import { colors, radii, segmentedToggle } from '@/constants/theme';

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
};

type Props<T extends string> = {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
};

// Row of equal-width choices; the selected one is filled maroon, the rest are cream.
export function SegmentedToggle<T extends string>({ options, value, onChange, style }: Props<T>) {
  return (
    <View style={[styles.row, style]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Button
            key={option.value}
            label={option.label}
            variant={selected ? 'primary' : 'cream'}
            selected={selected}
            // A tick when the choice changes; nothing for re-pressing the current one.
            haptic={selected ? 'none' : 'selection'}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && styles.selected]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: segmentedToggle.gap,
  },
  segment: {
    flex: 1,
    height: segmentedToggle.height,
    paddingVertical: 0,
    paddingHorizontal: 0,
    borderRadius: radii.lg,
  },
  // Figma gives the selected segment the same line border as the cream ones.
  selected: {
    borderWidth: 1,
    borderColor: colors.line,
  },
});
