export const colors = {
  maroon: '#9E4554',
  maroonDark: '#54212B',
  cream: '#FAF4EA',
  creamDeep: '#EDE0D1',
  line: '#E0D4C9',
  muted: '#8F7575',
  white: '#FFFFFF',
  // 8-digit hex: alpha 0x1A ≈ 10%, 0x24 ≈ 14%, 0x0F ≈ 6%
  maroonTint: '#9E45541A',
  shadow: '#54212B24',
  shadowSoft: '#54212B0F',
} as const;

export const fonts = {
  heading: 'YoungSerif_400Regular',
} as const;

export const fontSizes = {
  title: 28,
  section: 17,
  cardTitle: 16,
  body: 15,
  subtitle: 14,
  small: 13,
  tabLabel: 12,
  meta: 12,
  caption: 11,
  postcardCaption: 10,
} as const;

export const fontWeights = {
  semibold: '600',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radii = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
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
  postcard: {
    offsetX: 0,
    offsetY: 4,
    blurRadius: 10,
    color: colors.shadowSoft,
  },
  postcardFront: {
    offsetX: 0,
    offsetY: 4,
    blurRadius: 10,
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

// Small rounded label on the map ("You are here", "5 mi").
export const pill = {
  paddingX: 10,
  paddingY: 5,
} as const;

export const button = {
  paddingX: 20,
  paddingY: 10,
} as const;

// Discover map placeholder. Image/circle sizes and offsets come from the Figma frame.
export const mapPlaceholder = {
  maxHeight: 396,
  image: { width: 578, height: 535, left: -142, top: -5 },
  radiusCircle: { width: 323, height: 317 },
  youDot: 18,
  // "You are here" label sits this far below the map centre.
  youLabelOffset: 17,
  // Bottom of the radius label sits this far above the bottom of the circle.
  radiusLabelInset: 21,
} as const;

export const miniPostcard = {
  photoWidth: 96,
  photoHeight: 74,
  padding: 6,
  paddingBottom: 8,
  gap: 6,
  // Rotated cards counter-rotate a larger photo so it stays level and fills the frame.
  rotatedPhoto: { width: 220, height: 147 },
} as const;

// Fanned stack in the "Hunts nearby" card, front card first.
export const postcardStack = {
  width: 144,
  cards: [
    { left: 21, top: 13, rotation: 0 },
    { left: 23.5, top: 2, rotation: -5 },
    { left: 8, top: 29, rotation: 7 },
  ],
} as const;

export const huntsNearbyCard = {
  height: 156,
  infoTop: 21,
  infoGap: 4,
  // Extra space between the "Closest" line and the button.
  buttonGap: 8,
} as const;
