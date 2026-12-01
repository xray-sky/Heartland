import { useEffect, useRef } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { colors, fontSizes, motion } from '@/constants/theme';

type Props = {
  // Filled heart, "Hearted". Turning true plays the pop.
  hearted: boolean;
  disabled?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

// "♡ Heart it" / "♥ Hearted" on Found It. The heart fills and pops (grows, then springs back)
// the moment it is hearted, with a light haptic from the button. Reduce Motion: no pop.
export function HeartButton({ hearted, disabled, onPress, style }: Props) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const wasHearted = useRef(hearted);

  useEffect(() => {
    if (hearted && !wasHearted.current && !reduceMotion) {
      scale.set(
        withSequence(
          withTiming(motion.heartPopScale, { duration: motion.heartPopMs, easing: motion.easeOut }),
          withSpring(1, motion.spring),
        ),
      );
    }
    wasHearted.current = hearted;
  }, [hearted, reduceMotion, scale]);

  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Button
      label={hearted ? 'Hearted' : 'Heart it'}
      variant="secondary"
      size="large"
      haptic="impact"
      disabled={disabled}
      onPress={onPress}
      // Hearted is final (one per visit), but should look done, not greyed out like a failure.
      style={[style, hearted && styles.done]}
      icon={
        <Animated.Text style={[styles.heart, popStyle]} testID={hearted ? 'heart-filled' : 'heart-empty'}>
          {hearted ? '♥' : '♡'}
        </Animated.Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  done: {
    opacity: 1,
  },
  heart: {
    fontSize: fontSizes.body,
    color: colors.maroon,
  },
});
