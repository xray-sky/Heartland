export const colors = {
  maroon: '#9E4554',
  maroonDark: '#54212B',
  cream: '#FAF4EA',
  creamDeep: '#EDE0D1',
  line: '#E0D4C9',
  muted: '#8F7575',
  white: '#FFFFFF',
  // 8-digit hex: alpha 0x1A ≈ 10%, 0x24 ≈ 14%
  maroonTint: '#9E45541A',
  shadow: '#54212B24',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 24,
} as const;

export const radii = {
  tab: 22,
  pill: 32,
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
  labelSize: 11,
  strokeActive: 2.2,
  strokeInactive: 1.8,
} as const;
