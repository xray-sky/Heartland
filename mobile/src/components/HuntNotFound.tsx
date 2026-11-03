import { StyleSheet, Text } from 'react-native';

import { Button } from '@/components/Button';
import { colors, fontSizes, spacing } from '@/constants/theme';

type Props = {
  onBack: () => void;
};

// Shown by hunt screens when the id in the route doesn't match a hunt.
export function HuntNotFound({ onBack }: Props) {
  return (
    <>
      <Text style={styles.message}>Hunt not found</Text>
      <Button label="Back to Discover" onPress={onBack} />
    </>
  );
}

const styles = StyleSheet.create({
  message: {
    marginVertical: spacing.md,
    fontSize: fontSizes.body,
    color: colors.muted,
  },
});
