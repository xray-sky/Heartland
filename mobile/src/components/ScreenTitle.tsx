import { StyleSheet, Text, View } from 'react-native';

import { colors, fontSizes, fonts, spacing } from '@/constants/theme';

type Props = {
  title: string;
  subtitle?: string;
  // Maroon instead of the usual dark text, for celebratory titles.
  accent?: boolean;
};

export function ScreenTitle({ title, subtitle, accent = false }: Props) {
  return (
    <View style={styles.container}>
      <Text role="heading" style={[styles.title, accent && styles.accent]}>
        {title}
      </Text>
      {subtitle != null && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
    paddingTop: spacing.md,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.title,
    color: colors.maroonDark,
    textAlign: 'left',
  },
  accent: {
    color: colors.maroon,
  },
  subtitle: {
    fontSize: fontSizes.subtitle,
    color: colors.muted,
  },
});
