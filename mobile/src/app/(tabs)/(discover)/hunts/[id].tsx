import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { colors, fontSizes, spacing } from '@/constants/theme';
import { huntDisplayName, mockNearbyResponse } from '@/data/mockHunts';

// Active Hunt. Placeholder until the hunt screen is built.
export default function ActiveHuntScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const hunt = mockNearbyResponse.locations.find((h) => String(h.id) === id);

  return (
    <Screen>
      <BackButton />
      <ScreenTitle title="Active Hunt" />
      <Text style={styles.name}>{hunt != null ? huntDisplayName(hunt) : 'Hunt not found'}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: {
    marginTop: spacing.sm,
    fontSize: fontSizes.body,
    color: colors.maroonDark,
  },
});
