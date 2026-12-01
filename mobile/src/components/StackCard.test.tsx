import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';
import { GestureHandlerRootView, State } from 'react-native-gesture-handler';
import { useReducedMotion, withSpring, withTiming } from 'react-native-reanimated';

import { huntStack } from '@/constants/theme';
import { getVisibleHunts, huntDisplayName, mockNearbyResponse } from '@/data/mockHunts';

import { StackCard } from './StackCard';

jest.mock('react-native-reanimated', () => {
  const mock = jest.requireActual('react-native-reanimated/mock');
  return {
    ...mock,
    useReducedMotion: jest.fn(() => false),
    withSpring: jest.fn(mock.withSpring),
    withTiming: jest.fn(mock.withTiming),
  };
});

const hunt = getVisibleHunts(mockNearbyResponse)[0];

// Drags the card horizontally by `distance`, letting go at `velocity` pt/s.
function swipe(distance: number, velocity = 0) {
  fireGestureHandler(getByGestureTestId('card'), [
    { state: State.BEGAN, translationX: 0, velocityX: 0 },
    { state: State.ACTIVE, translationX: distance / 2, velocityX: velocity },
    { state: State.ACTIVE, translationX: distance, velocityX: velocity },
    { state: State.END, translationX: distance, velocityX: velocity },
  ]);
}

// A quick tap on the card, without moving.
function tap() {
  fireGestureHandler(getByGestureTestId('card-tap'), [
    { state: State.BEGAN },
    { state: State.ACTIVE },
    { state: State.END },
  ]);
}

async function renderTopCard({ canGoNext = true, onPress }: { canGoNext?: boolean; onPress?: () => void } = {}) {
  const onSwiped = jest.fn();
  await render(
    <GestureHandlerRootView>
      <StackCard
        hunt={hunt}
        depth={0}
        fadeIn={false}
        canGoNext={canGoNext}
        returnedFrom={null}
        riffleKey={0}
        onSwiped={onSwiped}
        onPress={onPress}
        gestureTestID="card"
      />
    </GestureHandlerRootView>,
  );
  return onSwiped;
}

beforeEach(() => {
  jest.mocked(useReducedMotion).mockReturnValue(false);
  jest.mocked(withSpring).mockClear();
  jest.mocked(withTiming).mockClear();
});

describe('StackCard', () => {
  it.each([
    ['left', -1],
    ['right', 1],
  ] as const)('a %s swipe flies the card off that way and moves on', async (direction, sign) => {
    const onSwiped = await renderTopCard();

    swipe(sign * (huntStack.swipeThreshold + 50));
    await waitFor(() => expect(onSwiped).toHaveBeenCalledWith(direction));
    expect(onSwiped).toHaveBeenCalledTimes(1);
    expect(withTiming).toHaveBeenCalledWith(sign * huntStack.flyOutDistance, expect.anything(), expect.any(Function));
  });

  it('a short quick flick counts', async () => {
    const onSwiped = await renderTopCard();

    // 40pt is well under the threshold, but at 1000pt/s it projects past it.
    swipe(-40, -1000);
    await waitFor(() => expect(onSwiped).toHaveBeenCalledWith('left'));
  });

  it('springs back on a short slow drag', async () => {
    const onSwiped = await renderTopCard();

    swipe(-huntStack.swipeThreshold / 2);
    swipe(huntStack.swipeThreshold / 2);
    expect(onSwiped).not.toHaveBeenCalled();
    expect(withSpring).toHaveBeenLastCalledWith(0, expect.anything());
  });

  it('a single card bounces back instead of being thrown away', async () => {
    const onSwiped = await renderTopCard({ canGoNext: false });

    swipe(-(huntStack.swipeThreshold + 50));
    swipe(huntStack.swipeThreshold + 50);
    expect(onSwiped).not.toHaveBeenCalled();
    expect(withSpring).toHaveBeenLastCalledWith(0, expect.anything());
  });

  it('cross-fades instead of flying off with Reduce Motion', async () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);
    const onSwiped = await renderTopCard();

    swipe(huntStack.swipeThreshold + 50);
    await waitFor(() => expect(onSwiped).toHaveBeenCalledWith('right'));
    expect(withTiming).toHaveBeenCalledWith(0, { duration: huntStack.crossFadeMs }, expect.any(Function));
    expect(withTiming).not.toHaveBeenCalledWith(huntStack.flyOutDistance, expect.anything(), expect.anything());
  });

  it('tapping the card calls onPress, with a light haptic, and does not move on', async () => {
    const onPress = jest.fn();
    const onSwiped = await renderTopCard({ onPress });

    tap();
    await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
    expect(onSwiped).not.toHaveBeenCalled();
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
  });

  it('a swipe is not a tap', async () => {
    const onPress = jest.fn();
    await renderTopCard({ onPress });

    swipe(-(huntStack.swipeThreshold + 50));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('is a button for screen readers, which starts the hunt too', async () => {
    const onPress = jest.fn();
    await renderTopCard({ onPress });

    const card = screen.getByRole('button', { name: `Start the hunt: ${huntDisplayName(hunt)}` });
    await fireEvent(card, 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is not tappable without onPress (e.g. while a hunt is starting)', async () => {
    await renderTopCard();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
