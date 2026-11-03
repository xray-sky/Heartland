import { fireEvent, render, screen } from '@testing-library/react-native';

import { getVisibleHunts, mockNearbyResponse, type Hunt } from '@/data/mockHunts';

import { HuntsNearbyCard } from './HuntsNearbyCard';

const hunts = getVisibleHunts(mockNearbyResponse);

describe('HuntsNearbyCard', () => {
  it('shows the count and the closest hunt with its distance', async () => {
    await render(<HuntsNearbyCard hunts={hunts} onOpen={jest.fn()} />);

    expect(screen.getByText('3 hunts nearby')).toBeOnTheScreen();
    expect(screen.getByText('Closest: Hidden mural, 0.9 mi')).toBeOnTheScreen();
  });

  it('leaves out the distance when no hunt has one', async () => {
    const noDistance: Hunt[] = hunts.map(({ distanceMiles: _distance, ...hunt }) => hunt);
    await render(<HuntsNearbyCard hunts={noDistance} onOpen={jest.fn()} />);

    expect(screen.getByText(`Closest: ${hunts[0].name}`)).toBeOnTheScreen();
  });

  it('calls onOpen when "Open hunts" is pressed', async () => {
    const onOpen = jest.fn();
    await render(<HuntsNearbyCard hunts={hunts} onOpen={onOpen} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Open hunts' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
