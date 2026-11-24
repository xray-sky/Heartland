import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Postcard } from '@/components/Postcard';
import { huntStack, motion, shadows } from '@/constants/theme';
import type { Hunt } from '@/data/mockHunts';
import { swipeOutcome } from '@/lib/huntDeck';

type Props = {
  hunt: Hunt;
  // 0 = top card. Changing it animates the card to its new slot.
  depth: number;
  // Fade in on mount (a card joining the back of an existing stack).
  fadeIn: boolean;
  // There is another card to move on to (a single card can't be swiped away).
  canGoNext: boolean;
  // There is a previous card to bring back; otherwise a right swipe just bounces.
  canGoBack: boolean;
  // This card was just brought back to the top: it comes in from the right.
  returning: boolean;
  // Changes on every shuffle: the card swings out and settles (the riffle).
  riffleKey: number;
  // Called once the top card has been thrown off to the left.
  onSwiped: () => void;
  // Called when the top card is swiped right and there is a previous card.
  onPrevious: () => void;
  // Lets tests find the pan gesture.
  gestureTestID?: string;
};

const firstTop = huntStack.cards[0].top;
const lowestTop = huntStack.cards[huntStack.cards.length - 1].top;
const timing = { duration: huntStack.moveMs };
const crossFade = { duration: huntStack.crossFadeMs };

// One card in the Nearby Hunts stack. The same instance is kept (keyed by hunt id) as it moves
// from the back to the top, so its photo never reloads. Only the top card can be swiped:
// left throws it off (next hunt), right brings the previous hunt back on top.
// Reduce Motion: cards cross-fade instead of flying, sliding or swinging.
export function StackCard({
  hunt,
  depth,
  fadeIn,
  canGoNext,
  canGoBack,
  returning,
  riffleKey,
  onSwiped,
  onPrevious,
  gestureTestID,
}: Props) {
  const reduceMotion = useReducedMotion();
  const slot = huntStack.cards[depth];
  const offsetY = useSharedValue(slot.top - firstTop);
  const tilt = useSharedValue(slot.rotation);
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(fadeIn ? 0 : 1);
  // 0 at rest, 1 fully fanned out (Shuffle).
  const fan = useSharedValue(0);
  // Set when this card is thrown off, so moving down from the top knows to reappear at the back.
  const thrown = useSharedValue(false);
  // Read by the gesture worklet, so they are always current there.
  const canGoNextSV = useSharedValue(canGoNext);
  const canGoBackSV = useSharedValue(canGoBack);
  const previousDepth = useRef(depth);
  const previousRiffle = useRef(riffleKey);

  useEffect(() => {
    canGoNextSV.set(canGoNext);
    canGoBackSV.set(canGoBack);
  }, [canGoBack, canGoBackSV, canGoNext, canGoNextSV]);

  // Comes in from the right onto the top of the stack, springing level (or fades in).
  const comeBack = () => {
    offsetY.set(0);
    tilt.set(huntStack.cards[0].rotation);
    if (reduceMotion) {
      translateX.set(0);
      opacity.set(0);
      opacity.set(withTiming(1, crossFade));
      return;
    }
    opacity.set(1);
    translateX.set(huntStack.flyOutDistance);
    translateX.set(withSpring(0, motion.spring));
  };

  useEffect(() => {
    if (returning && depth === 0) {
      // Brought back from beyond the visible cards: mounts straight onto the top.
      comeBack();
    } else {
      opacity.set(withTiming(1, timing));
    }
    // Mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const from = previousDepth.current;
    previousDepth.current = depth;
    if (from === depth) {
      return;
    }
    const target = huntStack.cards[depth];
    if (depth === 0 && returning) {
      comeBack();
      return;
    }
    if (from === 0 && thrown.get()) {
      // A thrown card coming back round to the back (stacks of 3 or fewer). It stays off screen
      // until now, then reappears hidden in its new slot and fades in.
      thrown.set(false);
      opacity.set(0);
      translateX.set(0);
      offsetY.set(target.top - firstTop);
      tilt.set(target.rotation);
      opacity.set(withTiming(1, timing));
      return;
    }
    // Moving down a slot because the previous card came back, or up because the top one left.
    translateX.set(withSpring(0, motion.spring));
    offsetY.set(withTiming(target.top - firstTop, timing));
    tilt.set(withTiming(target.rotation, timing));
    // comeBack only touches shared values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depth, returning, offsetY, opacity, thrown, tilt, translateX]);

  useEffect(() => {
    if (previousRiffle.current === riffleKey) {
      return;
    }
    previousRiffle.current = riffleKey;
    if (reduceMotion) {
      opacity.set(withSequence(withTiming(0.5, crossFade), withTiming(1, crossFade)));
      return;
    }
    fan.set(
      withSequence(
        withTiming(1, { duration: huntStack.riffle.outMs, easing: motion.easeOut }),
        withSpring(0, motion.spring),
      ),
    );
  }, [fan, opacity, reduceMotion, riffleKey]);

  const pan = usePanGesture({
    testID: gestureTestID,
    enabled: depth === 0,
    // Only horizontal drags; vertical movement is left alone.
    activeOffsetX: [-10, 10],
    failOffsetY: [-10, 10],
    onUpdate: (event) => {
      'worklet';
      const dx = event.translationX;
      // Left follows the finger (when there is a next card). Right is a rubber band: the top
      // card resists, whether or not there is a previous card to bring in.
      translateX.set(dx < 0 && canGoNextSV.get() ? dx : dx * huntStack.rubberBand);
    },
    onDeactivate: (event) => {
      'worklet';
      const outcome = swipeOutcome(event.translationX, event.velocityX);
      if (outcome === 'next' && canGoNextSV.get()) {
        thrown.set(true);
        if (reduceMotion) {
          opacity.set(
            withTiming(0, crossFade, (finished) => {
              if (finished) {
                translateX.set(0);
                scheduleOnRN(onSwiped);
              }
            }),
          );
          return;
        }
        // The card stays where it lands; it is only reset once the stack has moved it (see above).
        translateX.set(
          withTiming(-huntStack.flyOutDistance, { duration: huntStack.flyOutMs }, (finished) => {
            if (finished) {
              scheduleOnRN(onSwiped);
            }
          }),
        );
        return;
      }
      // Springs back: a cancelled swipe, a bounce when there's nothing to go back to, or making
      // way for the previous card coming back on top.
      translateX.set(reduceMotion ? 0 : withSpring(0, motion.spring));
      if (outcome === 'previous' && canGoBackSV.get()) {
        scheduleOnRN(onPrevious);
      }
    },
  });

  const animatedStyle = useAnimatedStyle(() => {
    const swing = Math.min(
      huntStack.maxSwipeTilt,
      Math.max(-huntStack.maxSwipeTilt, translateX.get() * huntStack.swipeTilt),
    );
    return {
      opacity: opacity.get(),
      transform: [
        { translateX: translateX.get() + fan.get() * slot.fan * huntStack.riffle.spreadX },
        { translateY: offsetY.get() },
        { rotate: `${tilt.get() + swing + fan.get() * slot.fan * huntStack.riffle.spreadTilt}deg` },
      ],
    };
  });

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, animatedStyle]} testID={`stack-card-${hunt.id}`}>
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
