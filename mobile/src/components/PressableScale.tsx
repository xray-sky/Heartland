import { useState } from 'react';
import { Pressable, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { motion } from '@/constants/theme';
import { playHaptic, type HapticKind } from '@/lib/haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style'> & {
  // Played on press. impact for primary actions, selection (default) for secondary and text
  // buttons, none when the caller plays its own (e.g. only when a tab actually changes).
  haptic?: HapticKind;
  style?: StyleProp<ViewStyle> | ((state: { pressed: boolean }) => StyleProp<ViewStyle>);
};

// The app's one pressable: shrinks to motion.pressScale while held, springs back on release,
// and plays a haptic on press. Disabled: no haptic, no animation. Reduce Motion: no scale,
// haptic kept.
export function PressableScale({ haptic = 'selection', disabled, onPress, onPressIn, onPressOut, style, ...rest }: Props) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  // Tracked here because the animated Pressable needs a plain style, not Pressable's callback.
  const [pressed, setPressed] = useState(false);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const handlePressIn = (event: GestureResponderEvent) => {
    setPressed(true);
    if (!disabled && !reduceMotion) {
      scale.set(withTiming(motion.pressScale, { duration: motion.durations.pressIn, easing: motion.easeOut }));
    }
    onPressIn?.(event);
  };

  const handlePressOut = (event: GestureResponderEvent) => {
    setPressed(false);
    scale.set(reduceMotion ? 1 : withSpring(1, motion.spring));
    onPressOut?.(event);
  };

  const handlePress = (event: GestureResponderEvent) => {
    if (disabled) {
      return;
    }
    playHaptic(haptic);
    onPress?.(event);
  };

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[typeof style === 'function' ? style({ pressed }) : style, animatedStyle]}
    />
  );
}
