import { render, screen } from '@testing-library/react-native';

import type { Hunt } from '@/data/mockHunts';

import { Postcard } from './Postcard';

const hunt: Hunt = {
  id: 1,
  name: 'Down under',
  photoUri: 'mock/hunt-bridge.jpg',
  hearts: 128,
  submitter: 'maya_r',
  distanceMiles: 1.2,
};

describe('Postcard', () => {
  it('shows the hunt details', async () => {
    await render(<Postcard hunt={hunt} />);

    expect(screen.getByText('Explore')).toBeOnTheScreen();
    expect(screen.getByText('by maya_r')).toBeOnTheScreen();
    expect(screen.getByText('1.2 mi away')).toBeOnTheScreen();
    expect(screen.getByText('128 likes')).toBeOnTheScreen();
  });

  it('keeps the name to one line', async () => {
    await render(<Postcard hunt={hunt} />);

    expect(screen.getByText('Down under').props.numberOfLines).toBe(1);
  });

  it('shows "Untitled spot" for an empty name and hides a missing distance', async () => {
    await render(<Postcard hunt={{ ...hunt, name: '', distanceMiles: undefined }} />);

    expect(screen.getByText('Untitled spot')).toBeOnTheScreen();
    expect(screen.queryByText(/mi away/)).toBeNull();
  });
});
