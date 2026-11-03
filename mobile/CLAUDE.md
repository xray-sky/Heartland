@AGENTS.md

# heartland mobile app

Gamified city-exploration app. iOS-first, tested in Expo Go. Expo SDK 58, Expo Router, TypeScript.
Pinned to Expo SDK 58 to match Expo Go. Don't upgrade without checking Expo Go supports the new SDK first.

## Structure
- src/app/                routes only Expo Router. tabs/ holds the 4 tab screens.
- src/components/         reusable UI (FloatingTabBar, Postcard, Button…)
- src/constants/theme.ts  colours, spacing, type. Never hard-code colours in screens.
- src/lib/api.ts          the only file that calls the Java server.

## Tabs and screens (names match Figma exactly)
Floating custom tab bar via the Tabs `tabBar` prop, with four tabs:
| Tab label | Route file             | Screen title (Figma) |
| Discover  | (tabs)/(discover)/index.tsx | Heartland (Home) |
| Post      | (tabs)/post.tsx        | Post A Spot          |
| Ranks     | (tabs)/ranks.tsx       | Leaderboard          |
| Me        | (tabs)/me.tsx          | (Username)           |
Me is the player's profile: a "Your Spots" / "Your Finds" stamp book.
Discover has its own Stack ((tabs)/(discover)/_layout.tsx), so these keep the tab bar with Discover highlighted:
- (discover)/hunts/index.tsx      → "Nearby Hunts" (postcard stack)
- (discover)/hunts/[id].tsx       → "Active Hunt"
- (discover)/hunts/[id]/found.tsx → "You found it!"
Check the installed expo-router types in node_modules before writing navigation code.

## Vocabulary
A player "posts a spot"; once posted, other players see it as a "hunt".
Use "hunt"/"hunts" in screen names and UI text, matching Figma.

## Design (from Figma)
Colours: maroon #9E4554, maroonDark #54212B (text), cream #FAF4EA, creamDeep #EDE0D1,
line #E0D4C9, muted #8F7575, white #FFFFFF.
Floating tab bar: white pill, 24px from screen sides and bottom (plus safe-area inset),
64px tall, radius 32, 1px #E0D4C9 border, soft shadow. Each tab = 22px line icon + 12px Young Serif label.
Active tab: maroon icon and label on a maroon 10%-opacity pill (radius 22). Inactive: muted.
Icons are 24x24 SVG line icons (react-native-svg): magnifying glass, camera, 3-bar podium, postage stamp with a filled heart.
Screen content needs bottom padding so it isn't hidden behind the floating bar.

## Design system
- Always use theme.ts values (colors, fonts, fontSizes, spacing, radii). Never hard-code colours, sizes or fonts.
- Wrap every screen in `Screen` (components/Screen.tsx) and use `ScreenTitle` for every screen title.
- Young Serif (`fonts.heading`) for titles, headings and tab bar labels only; system font for everything else.

## Rules
- Run `npx tsc --noEmit` before calling anything done.
- Small, reviewable changes; don't touch files outside the task.
- Explain what you changed and why.