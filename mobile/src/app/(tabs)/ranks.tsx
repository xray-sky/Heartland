import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';

export default function RanksScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Leaderboard</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: colors.maroonDark,
  },
});
