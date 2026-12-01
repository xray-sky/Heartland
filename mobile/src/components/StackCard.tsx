import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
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
import { huntDisplayName, type Hunt } from '@/data/mockHunts';
import { playHaptic } from '@/lib/haptics';
import { swipeOutcome, type SwipeDirection } from '@/lib/huntDeck';

type Props = {
  hunt: Hunt;
  // 0 = top card. Changing it animates the card to its new slot.
  depth: number;
  // Fade in on mount (a card joining the back of an existing stack).
  fadeIn: boolean;
  // There is another card to move on to (a single card can't be swiped away).
  canGoNext: boolean;
  // This card was just brought back to the top: it comes in from this side. null otherwise.
  returnedFrom: SwipeDirection | null;
  // Changes on every shuffle: the card swings out and settles (the riffle).
  riffleKey: number;
  // Called once the top card has been thrown off, with the way it went.
  onSwiped: (direction: SwipeDirection) => void;
  // Tapping the top card (e.g. starts the hunt). Leave out to make it not tappable, e.g. while
  // a hunt is starting.
  onPress?: () => void;
  // Lets tests find the pan gesture (and the tap, as `${gestureTestID}-tap`).
  gestureTestID?: string;
};

const firstTop = huntStack.cards[0].top;
const lowestTop = huntStack.cards[huntStack.cards.length - 1].top;
const timing = { duration: huntStack.moveMs };
const crossFade = { duration: huntStack.crossFadeMs };

// One card in the Nearby Hunts stack. The same instance is kept (keyed by hunt id) as it moves
// from the back to the top, so its photo never reloads. Only the top card can be swiped, either
// way, which throws it off that side (next hunt). A single card bounces back instead. Tapping
// the top card calls onPress; a drag never counts as a tap.
// Reduce Motion: cards cross-fade instead of flying, sliding or swinging.
export function StackCard({
  hunt,
  depth,
  fadeIn,
  canGoNext,
  returnedFrom,
  riffleKey,
  onSwiped,
  onPress,
  gestureTestID,
}: Props) {
  const reduceMotion = useReducedMotion();
  const slot = huntStack.cards[depth];
  const offsetY = useSharedValue(slot.top - firstTop);
  const tilt = useSharedValue(slot.rotation);
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(fadeIn ? 0 : 1);
  // Shrinks a little while a finger is down on the top card (tap feedback).
  const pressScale = useSharedValue(1);
  // 0 at rest, 1 fully fanned out (Shuffle).
  const fan = useSharedValue(0);
  // Set when this card is thrown off, so moving down from the top knows to reappear at the back.
  const thrown = useSharedValue(false);
  // Read by the gesture worklet, so it is always current there.
  const canGoNextSV = useSharedValue(canGoNext);
  const previousDepth = useRef(depth);
  const previousRiffle = useRef(riffleKey);

  useEffect(() => {
    canGoNextSV.set(canGoNext);
  }, [canGoNext, canGoNextSV]);

  // Comes back onto the top of the stack from the side it left, springing level (or fades in).
  const comeBack = (side: SwipeDirection) => {
    offsetY.set(0);
    tilt.set(huntStack.cards[0].rotation);
    if (reduceMotion) {
      translateX.set(0);
      opacity.set(0);
      opacity.set(withTiming(1, crossFade));
      return;
    }
    opacity.set(1);
    translateX.set(side === 'left' ? -huntStack.flyOutDistance : huntStack.flyOutDistance);
    translateX.set(withSpring(0, motion.spring));
  };

  useEffect(() => {
    if (returnedFrom != null && depth === 0) {
      // Brought back from beyond the visible cards: mounts straight onto the top.
      comeBack(returnedFrom);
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
    if (depth === 0 && returnedFrom != null) {
      comeBack(returnedFrom);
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
  }, [depth, returnedFrom, offsetY, opacity, thrown, tilt, translateX]);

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
      // Follows the finger; a single card resists like a rubber band, as it can't be thrown.
      translateX.set(canGoNextSV.get() ? dx : dx * huntStack.rubberBand);
    },
    onDeactivate: (event) => {
      'worklet';
      const outcome = swipeOutcome(event.translationX, event.velocityX);
      if (outcome !== 'none' && canGoNextSV.get()) {
        thrown.set(true);
        if (reduceMotion) {
          opacity.set(
            withTiming(0, crossFade, (finished) => {
              if (finished) {
                translateX.set(0);
                scheduleOnRN(onSwiped, outcome);
              }
            }),
          );
          return;
        }
        // The card stays where it lands; it is only reset once the stack has moved it (see above).
        const target = outcome === 'left' ? -huntStack.flyOutDistance : huntStack.flyOutDistance;
        translateX.set(
          withTiming(target, { duration: huntStack.flyOutMs }, (finished) => {
            if (finished) {
              scheduleOnRN(onSwiped, outcome);
            }
          }),
        );
        return;
      }
      // Springs back: a cancelled swipe, or a single card bouncing.
      translateX.set(reduceMotion ? 0 : withSpring(0, motion.spring));
    },
  });

  const tappable = depth === 0 && onPress != null;
  const press = () => {
    playHaptic('impact');
    onPress?.();
  };

  const tap = useTapGesture({
    testID: gestureTestID == null ? undefined : `${gestureTestID}-tap`,
    enabled: tappable,
    // Moving further than this is a drag, so the pan gets it instead.
    maxDistance: huntStack.tapSlop,
    onBegin: () => {
      'worklet';
      if (!reduceMotion) {
        pressScale.set(withTiming(motion.pressScale, { duration: motion.durations.pressIn, easing: motion.easeOut }));
      }
    },
    onActivate: () => {
      'worklet';
      scheduleOnRN(press);
    },
    onFinalize: () => {
      'worklet';
      pressScale.set(reduceMotion ? 1 : withSpring(1, motion.spring));
    },
  });

  // Whichever recognises first wins: a tap, or a drag (which cancels the tap).
  const gesture = useCompetingGestures(pan, tap);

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
        { scale: pressScale.get() },
      ],
    };
  });

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[styles.card, animatedStyle]}
        testID={`stack-card-${hunt.id}`}
        // Screen readers: the top card is a button that does the same as tapping it.
        accessible={tappable}
        role={tappable ? 'button' : undefined}
        accessibilityLabel={tappable ? `Start the hunt: ${huntDisplayName(hunt)}` : undefined}
        accessibilityActions={tappable ? [{ name: 'activate' }] : undefined}
        onAccessibilityAction={tappable ? press : undefined}>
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
