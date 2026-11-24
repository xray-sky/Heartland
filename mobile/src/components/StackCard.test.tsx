import { render, waitFor } from '@testing-library/react-native';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';
import { GestureHandlerRootView, State } from 'react-native-gesture-handler';
import { useReducedMotion, withSpring, withTiming } from 'react-native-reanimated';

import { huntStack } from '@/constants/theme';
import { getVisibleHunts, mockNearbyResponse } from '@/data/mockHunts';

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

async function renderTopCard({ canGoNext = true, canGoBack = true } = {}) {
  const onSwiped = jest.fn();
  const onPrevious = jest.fn();
  await render(
    <GestureHandlerRootView>
      <StackCard
        hunt={hunt}
        depth={0}
        fadeIn={false}
        canGoNext={canGoNext}
        canGoBack={canGoBack}
        returning={false}
        riffleKey={0}
        onSwiped={onSwiped}
        onPrevious={onPrevious}
        gestureTestID="card"
      />
    </GestureHandlerRootView>,
  );
  return { onSwiped, onPrevious };
}

beforeEach(() => {
  jest.mocked(useReducedMotion).mockReturnValue(false);
  jest.mocked(withSpring).mockClear();
  jest.mocked(withTiming).mockClear();
});

describe('StackCard', () => {
  it('a left swipe flies the card off to the left and moves on', async () => {
    const { onSwiped, onPrevious } = await renderTopCard();

    swipe(-(huntStack.swipeThreshold + 50));
    await waitFor(() => expect(onSwiped).toHaveBeenCalledTimes(1));
    expect(onPrevious).not.toHaveBeenCalled();
    expect(withTiming).toHaveBeenCalledWith(-huntStack.flyOutDistance, expect.anything(), expect.any(Function));
  });

  it('a right swipe asks for the previous card and does not throw this one', async () => {
    const { onSwiped, onPrevious } = await renderTopCard();

    swipe(huntStack.swipeThreshold + 50);
    await waitFor(() => expect(onPrevious).toHaveBeenCalledTimes(1));
    expect(onSwiped).not.toHaveBeenCalled();
  });

  it('a short quick flick counts', async () => {
    const { onSwiped } = await renderTopCard();

    // 40pt is well under the threshold, but at 1000pt/s it projects past it.
    swipe(-40, -1000);
    await waitFor(() => expect(onSwiped).toHaveBeenCalledTimes(1));
  });

  it('springs back on a short slow drag', async () => {
    const { onSwiped, onPrevious } = await renderTopCard();

    swipe(-huntStack.swipeThreshold / 2);
    swipe(huntStack.swipeThreshold / 2);
    expect(onSwiped).not.toHaveBeenCalled();
    expect(onPrevious).not.toHaveBeenCalled();
  });

  it('bounces back on a right swipe when there is no previous card', async () => {
    const { onSwiped, onPrevious } = await renderTopCard({ canGoBack: false });

    swipe(huntStack.swipeThreshold + 50);
    expect(onPrevious).not.toHaveBeenCalled();
    expect(onSwiped).not.toHaveBeenCalled();
    expect(withSpring).toHaveBeenLastCalledWith(0, expect.anything());
  });

  it('a single card is not thrown away', async () => {
    const { onSwiped } = await renderTopCard({ canGoNext: false });

    swipe(-(huntStack.swipeThreshold + 50));
    expect(onSwiped).not.toHaveBeenCalled();
  });

  it('cross-fades instead of flying off with Reduce Motion', async () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);
    const { onSwiped } = await renderTopCard();

    swipe(-(huntStack.swipeThreshold + 50));
    await waitFor(() => expect(onSwiped).toHaveBeenCalledTimes(1));
    expect(withTiming).toHaveBeenCalledWith(0, { duration: huntStack.crossFadeMs }, expect.any(Function));
    expect(withTiming).not.toHaveBeenCalledWith(-huntStack.flyOutDistance, expect.anything(), expect.anything());
  });
});
