import { render, waitFor } from '@testing-library/react-native';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';
import { GestureHandlerRootView, State } from 'react-native-gesture-handler';

import { huntStack } from '@/constants/theme';
import { getVisibleHunts, mockNearbyResponse } from '@/data/mockHunts';

import { StackCard } from './StackCard';

const hunt = getVisibleHunts(mockNearbyResponse)[0];

// Drags the card horizontally by `distance` and lets go.
function swipe(distance: number) {
  fireGestureHandler(getByGestureTestId('card'), [
    { state: State.BEGAN, translationX: 0 },
    { state: State.ACTIVE, translationX: distance / 2 },
    { state: State.ACTIVE, translationX: distance },
    { state: State.END, translationX: distance },
  ]);
}

async function renderTopCard() {
  const onSwiped = jest.fn();
  await render(
    <GestureHandlerRootView>
      <StackCard hunt={hunt} depth={0} fadeIn={false} onSwiped={onSwiped} gestureTestID="card" />
    </GestureHandlerRootView>,
  );
  return onSwiped;
}

describe('StackCard', () => {
  it.each([1, -1])('moves on when swiped far enough (direction %d)', async (direction) => {
    const onSwiped = await renderTopCard();

    swipe(direction * (huntStack.swipeThreshold + 50));
    await waitFor(() => expect(onSwiped).toHaveBeenCalledTimes(1));
  });

  it('springs back on a short drag', async () => {
    const onSwiped = await renderTopCard();

    swipe(huntStack.swipeThreshold / 2);
    expect(onSwiped).not.toHaveBeenCalled();
  });
});
