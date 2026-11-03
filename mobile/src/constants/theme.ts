export const colors = {
  maroon: '#9E4554',
  maroonDark: '#54212B',
  cream: '#FAF4EA',
  creamDeep: '#EDE0D1',
  line: '#E0D4C9',
  muted: '#8F7575',
  white: '#FFFFFF',
  inputBackground: '#FFFFFF14',
  inputBorder: '#FFFFFF33',
  placeholder: '#FFFFFF99',
  divider: '#FFFFFF33',
  // 8-digit hex: alpha 0x1A ≈ 10%, 0x24 ≈ 14%
  maroonTint: '#9E45541A',
  shadow: '#54212B24',
} as const;

export const fonts = {
  heading: 'YoungSerif_400Regular',
} as const;

export const fontSizes = {
  title: 28,
  section: 17,
  body: 15,
  subtitle: 14,
  small: 13,
  tabLabel: 12,
  caption: 11,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  tab: 22,
  pill: 999,
} as const;

export const shadows = {
  floating: {
    offsetX: 0,
    offsetY: 8,
    blurRadius: 24,
    color: colors.shadow,
  },
} as const;

export const tabBar = {
  height: 64,
  inset: spacing.lg,
  iconSize: 22,
  strokeActive: 2.2,
  strokeInactive: 1.8,
} as const;
