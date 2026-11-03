import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Postcard } from '@/components/Postcard';
import { huntStack, shadows } from '@/constants/theme';
import type { Hunt } from '@/data/mockHunts';

type Props = {
  hunt: Hunt;
  // 0 = top card. Changing it animates the card to its new slot.
  depth: number;
  // Fade in on mount (a card joining the back of an existing stack).
  fadeIn: boolean;
  // Called once the top card has been thrown off screen.
  onSwiped: () => void;
  // Lets tests find the pan gesture.
  gestureTestID?: string;
};

const firstTop = huntStack.cards[0].top;
const lowestTop = huntStack.cards[huntStack.cards.length - 1].top;
const timing = { duration: huntStack.moveMs };

// One card in the Nearby Hunts stack. The same instance is kept (keyed by hunt id) as it moves
// from the back to the top, so its photo never reloads. Only the top card can be swiped.
export function StackCard({ hunt, depth, fadeIn, onSwiped, gestureTestID }: Props) {
  const slot = huntStack.cards[depth];
  const offsetY = useSharedValue(slot.top - firstTop);
  const tilt = useSharedValue(slot.rotation);
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(fadeIn ? 0 : 1);
  const previousDepth = useRef(depth);

  useEffect(() => {
    opacity.value = withTiming(1, timing);
  }, [opacity]);

  useEffect(() => {
    const from = previousDepth.current;
    previousDepth.current = depth;
    if (from === depth) {
      return;
    }
    const target = huntStack.cards[depth];
    if (from === 0) {
      // A thrown card coming back round to the back (stacks of 3 or fewer). It stays off screen
      // until now, then reappears hidden in its new slot and fades in.
      opacity.value = 0;
      translateX.value = 0;
      offsetY.value = target.top - firstTop;
      tilt.value = target.rotation;
      opacity.value = withTiming(1, timing);
      return;
    }
    offsetY.value = withTiming(target.top - firstTop, timing);
    tilt.value = withTiming(target.rotation, timing);
  }, [depth, offsetY, opacity, tilt, translateX]);

  const pan = usePanGesture({
    testID: gestureTestID,
    enabled: depth === 0,
    // Only horizontal drags; vertical movement is left alone.
    activeOffsetX: [-10, 10],
    failOffsetY: [-10, 10],
    onUpdate: (event) => {
      'worklet';
      translateX.value = event.translationX;
    },
    onDeactivate: (event) => {
      'worklet';
      if (Math.abs(event.translationX) < huntStack.swipeThreshold) {
        translateX.value = withSpring(0);
        return;
      }
      // The card stays where it lands; it is only reset once the stack has moved it (see above).
      const target = Math.sign(event.translationX) * huntStack.flyOutDistance;
      translateX.value = withTiming(target, { duration: huntStack.flyOutMs }, (finished) => {
        if (finished) {
          scheduleOnRN(onSwiped);
        }
      });
    },
  });

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateX: translateX.value },
      { translateY: offsetY.value },
      { rotate: `${tilt.value + translateX.value * huntStack.swipeTilt}deg` },
    ],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, animatedStyle]}>
        <Postcard hunt={hunt} style={[styles.fill, depth > 0 && styles.backShadow]} />
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  // Every card sits in the top slot; translateY moves lower cards down, so heights match.
  card: {
    position: 'absolute',
    top: firstTop,
    bottom: lowestTop - firstTop + huntStack.bottomRoom,
  },
  fill: {
    flex: 1,
  },
  backShadow: {
    boxShadow: [shadows.cardBack],
  },
});
