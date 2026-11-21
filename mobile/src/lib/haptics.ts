import * as Haptics from 'expo-haptics';

// impact: a light tap, for primary actions (Start the hunt, Found it!, Post spot, Log in).
// selection: the lighter "tick", for secondary/text buttons and switching tabs or segments.
export type HapticKind = 'impact' | 'selection' | 'none';

// Plays a haptic and never throws: devices and platforms without haptics (web, simulators,
// some Androids) reject or throw, and a missing buzz must not break the button.
export function playHaptic(kind: HapticKind): void {
  if (kind === 'none') {
    return;
  }
  try {
    const played = kind === 'impact' ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light) : Haptics.selectionAsync();
    played.catch(() => {});
  } catch {
    // Unsupported platform: no haptic.
  }
}
