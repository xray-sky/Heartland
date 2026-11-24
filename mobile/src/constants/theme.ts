import { Easing } from 'react-native-reanimated';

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
  // 8-digit hex: alpha 0x1A ≈ 10%, 0x24 ≈ 14%, 0x12 ≈ 7%, 0x0F ≈ 6%
  maroonTint: '#9E45541A',
  shadow: '#54212B24',
  shadowLight: '#54212B12',
  // Search-radius fill on the real map, 0x22 ≈ 13%.
  maroonFill: '#9E455422',
  shadowSoft: '#54212B0F',
  // Stamp book (Me): 0xCC ≈ 80%, 0x99 ≈ 60%, 0x1F ≈ 12%.
  maroonLabel: '#9E4554CC',
  maroonDash: '#9E455499',
  whiteSoft: '#FFFFFF99',
  shadowStamp: '#54212B1F',
} as const;

export const fonts = {
  heading: 'YoungSerif_400Regular',
} as const;

export const fontSizes = {
  title: 28,
  message: 16,
  postcardTitle: 20,
  section: 17,
  cardTitle: 16,
  body: 15,
  subtitle: 14,
  small: 13,
  tabLabel: 12,
  meta: 12,
  caption: 11,
  postcardCaption: 10,
  stampMeta: 9,
  // "+" in the stamp book's Post a spot slot.
  stampAdd: 24,
  // Young Serif labels on the User Settings buttons.
  settingsButton: 24,
} as const;

export const fontWeights = {
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radii = {
  hairline: 2,
  xs: 4,
  postcard: 6,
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
  // Full-size postcards on Nearby Hunts.
  card: {
    offsetX: 0,
    offsetY: 10,
    blurRadius: 24,
    color: colors.shadow,
  },
  cardBack: {
    offsetX: 0,
    offsetY: 4,
    blurRadius: 12,
    color: colors.shadowLight,
  },
  stamp: {
    offsetX: 0,
    offsetY: 2,
    blurRadius: 6,
    color: colors.shadowStamp,
  },
} as const;

export const tabBar = {
  height: 64,
  inset: spacing.lg,
  iconSize: 22,
  strokeActive: 2.2,
  strokeInactive: 1.8,
} as const;

// Press and tab animations (PressableScale, FloatingTabBar). Keep them small and quick: they
// confirm a touch, they aren't decoration.
export const motion = {
  // Buttons shrink to this while held, then spring back.
  pressScale: 0.96,
  // The newly active tab's icon grows to this.
  tabIconScale: 1.12,
  // The active tab's pill grows in from this scale (and from transparent).
  tabPillFromScale: 0.85,
  // Gentle spring (damping ratio ≈ 0.7): settles in about 200–300ms with a hint of overshoot.
  // Used for release and for a tab becoming active.
  spring: { damping: 20, stiffness: 260, mass: 0.8 },
  durations: {
    // Press-in, so the shrink tracks the finger.
    pressIn: 120,
    // A tab easing back to inactive.
    tabOut: 160,
  },
  // Heart it: the heart grows to heartPopScale over heartPopMs, then springs back (motion.spring).
  heartPopScale: 1.4,
  heartPopMs: 110,
  // Ease-out for timed animations: fast start, soft landing.
  easeOut: Easing.out(Easing.quad),
} as const;

// Small rounded label on the map ("You are here", "5 mi").
export const pill = {
  paddingX: 10,
  paddingY: 5,
} as const;

export const button = {
  paddingX: 20,
  paddingY: 10,
  paddingYLarge: 14,
  // Between an icon and the label.
  iconGap: 6,
  // User Settings buttons.
  heightXl: 57,
} as const;

// Your Spots / Your Finds switch on Me.
export const segmentedToggle = {
  height: 34,
  gap: 10,
} as const;

// One stamp in the stamp book (Me). Sizes from the Figma frames.
export const stamp = {
  width: 94,
  height: 128,
  inset: 7,
  photo: { width: 80, height: 78 },
  photoRadius: 1,
  nameGap: 7,
  metaGap: 3,
  // The perforation overlay is 3pt bigger than the stamp on every side.
  perforationOffset: -3,
  slotBorderWidth: 1.2,
} as const;

export const stampBook = {
  columns: 3,
  padding: 16,
  gap: 12,
  rowGap: 14,
  columnGap: 12,
  labelTracking: 1.5,
  postSlotGap: 2,
  // Space between the book and the caption under it.
  captionGap: 10,
} as const;

// Me header: the gear sits slightly above the username.
export const profile = {
  gearTop: 7,
  sectionGap: 14,
} as const;

export const userSettings = {
  // Back arrow's 44pt touch target hangs 11pt into the side padding (Figma: x 13 vs 24).
  backInset: -11,
  backSize: 44,
  listTop: 48,
  gap: 32,
} as const;

// Map placeholder. Image/circle sizes and offsets come from the Figma frames.
export const mapPlaceholder = {
  youDot: 18,
  // "You are here" label sits this far below the dot's centre.
  youLabelOffset: 17,
  // Bottom of the radius label sits this far above the bottom of the circle.
  radiusLabelInset: 21,
  views: {
    // Discover: search radius centred on you.
    search: {
      maxHeight: 396,
      image: { width: 578, height: 535, left: -142, top: -5 },
      circle: { width: 323, height: 317 },
      // You, relative to the map centre; the circle, relative to you.
      youOffset: { x: 0, y: 0 },
      circleOffset: { x: 0, y: 0 },
    },
    // Active Hunt: zoomed in, with the hunt's area just off your position.
    hunt: {
      maxHeight: 635,
      image: { width: 1305, height: 1207, left: -667, top: -137 },
      circle: { width: 251, height: 245 },
      youOffset: { x: 4, y: -20 },
      circleOffset: { x: 17.5, y: 15.5 },
    },
  },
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

// Full postcard (Nearby Hunts).
export const postcard = {
  width: 310,
  padding: 12,
  paddingBottom: 16,
  gap: 12,
  infoGap: 4,
  photoHeight: 290,
} as const;

// Nearby Hunts stack: top card first, the others cascade 10pt lower each.
export const huntStack = {
  maxHeight: 500,
  // fan: which way (and how far, as a fraction of riffle.spreadX) each slot swings on Shuffle.
  cards: [
    { top: 6, rotation: 0, fan: -1 },
    { top: 16, rotation: 1.5, fan: 1 },
    { top: 26, rotation: -1.5, fan: -0.6 },
  ],
  // Room left under the lowest card (Figma: 500 - 26 - 433).
  bottomRoom: 41,
  // A swipe counts once its projected distance (pt) passes swipeThreshold: the drag so far plus
  // velocity (pt/s) x velocityProjection (s), so a short quick flick is enough. Drags shorter
  // than minSwipeDistance never count, so a tap-flick doesn't skip a card.
  swipeThreshold: 80,
  velocityProjection: 0.2,
  minSwipeDistance: 20,
  // The card flies this far off, and a card brought back comes in from this far out.
  flyOutDistance: 500,
  // Degrees of tilt per pt dragged, capped at maxSwipeTilt so the tilt stays slight.
  swipeTilt: 1 / 20,
  maxSwipeTilt: 10,
  // A single card (nothing to swipe to) moves this fraction of the finger (rubber band).
  rubberBand: 0.35,
  flyOutMs: 200,
  // A finger moving further than this (pt) is a drag, not a tap on the card.
  tapSlop: 10,
  // Cards moving up a slot, and a new back card fading in.
  moveMs: 220,
  // Shuffle: the cards swing out for outMs, then spring back with motion.spring (about 300ms
  // in all). spreadX in pt, spreadTilt in degrees, for a card whose fan is 1.
  riffle: { outMs: 110, spreadX: 22, spreadTilt: 6 },
  // Reduce Motion: cards cross-fade over this instead of flying or sliding.
  crossFadeMs: 180,
} as const;

// Location pill under the Discover title (Figma).
export const locationBanner = {
  height: 46,
  borderWidth: 1.5,
  fontSize: 17,
  pinIcon: { width: 24, height: 30 },
  // Soft bar shown while the area name loads.
  placeholderWidth: '55%',
  placeholderHeight: 14,
} as const;

// "‹ Previous card" under the stack: a small pill, with a bigger touch area.
export const deckHint = {
  paddingX: 10,
  paddingY: 4,
  hitSlop: 10,
} as const;

export const nearbyHunts = {
  shuffleWidth: 110,
  actionsGap: 12,
} as const;

// Active Hunt: hunt card in the map's top-left corner, actions along its bottom edge.
export const activeHunt = {
  cardInset: { left: 8, top: 7 },
  cardWidth: 118,
  cardPhoto: { width: 92, height: 95 },
  actionsInset: { side: 17, bottom: 12 },
} as const;

// Discover's real map (react-native-maps).
export const discoverMap = {
  maxHeight: 396,
  // Space around the search circle when the map zooms to fit it.
  edgePadding: 40,
  circleStrokeWidth: 2,
  circleDash: [6, 6],
} as const;
