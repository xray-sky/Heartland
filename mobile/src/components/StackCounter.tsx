import { StyleSheet, Text } from 'react-native';

import { colors, fontSizes, fontWeights } from '@/constants/theme';

type Props = {
  // 1-based position of the top card.
  position: number;
  total: number;
};

// "1 of 12"
export function StackCounter({ position, total }: Props) {
  return (
    <Text style={styles.count}>
      {position} of {total}
    </Text>
  );
}

const styles = StyleSheet.create({
  count: {
    textAlign: 'center',
    fontSize: fontSizes.small,
    fontWeight: fontWeights.semibold,
    color: colors.maroon,
  },
});
