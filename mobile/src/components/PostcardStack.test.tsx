import { render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { getVisibleHunts, huntDisplayName, mockNearbyResponse } from '@/data/mockHunts';

import { PostcardStack } from './PostcardStack';

const hunts = getVisibleHunts(mockNearbyResponse);

function stack(topIndex: number) {
  return (
    <GestureHandlerRootView>
      <PostcardStack hunts={hunts} topIndex={topIndex} onNext={jest.fn()} />
    </GestureHandlerRootView>
  );
}

describe('PostcardStack', () => {
  it('shows each visible hunt once', async () => {
    await render(stack(0));

    for (const hunt of hunts) {
      expect(screen.getAllByText(huntDisplayName(hunt))).toHaveLength(1);
    }
  });

  it('keeps the same card instance when it moves up to the top', async () => {
    const result = await render(stack(0));
    const next = screen.getByText(huntDisplayName(hunts[1]));

    await result.rerender(stack(1));

    // Same instance means no remount, so the photo isn't reloaded.
    expect(screen.getByText(huntDisplayName(hunts[1]))).toBe(next);
  });
});
