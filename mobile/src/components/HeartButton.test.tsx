import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { useReducedMotion, withSequence, withTiming } from 'react-native-reanimated';

import { motion } from '@/constants/theme';

import { HeartButton } from './HeartButton';

jest.mock('react-native-reanimated', () => {
  const mock = jest.requireActual('react-native-reanimated/mock');
  return {
    ...mock,
    useReducedMotion: jest.fn(() => false),
    withSequence: jest.fn(mock.withSequence),
    withTiming: jest.fn(mock.withTiming),
  };
});

beforeEach(() => {
  jest.mocked(useReducedMotion).mockReturnValue(false);
  jest.mocked(withSequence).mockClear();
  jest.mocked(withTiming).mockClear();
  jest.mocked(Haptics.impactAsync).mockClear();
});

describe('HeartButton', () => {
  it('shows an empty heart, plays a light haptic on press', async () => {
    const onPress = jest.fn();
    await render(<HeartButton hearted={false} onPress={onPress} />);

    expect(screen.getByTestId('heart-empty')).toHaveTextContent('♡');
    await fireEvent.press(screen.getByRole('button', { name: 'Heart it' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
  });

  it('fills the heart and pops when it becomes hearted', async () => {
    const result = await render(<HeartButton hearted={false} onPress={jest.fn()} />);
    expect(withSequence).not.toHaveBeenCalled();

    await result.rerender(<HeartButton hearted disabled onPress={jest.fn()} />);
    expect(screen.getByTestId('heart-filled')).toHaveTextContent('♥');
    expect(screen.getByRole('button', { name: 'Hearted' })).toBeDisabled();
    expect(withTiming).toHaveBeenCalledWith(motion.heartPopScale, expect.objectContaining({ duration: motion.heartPopMs }));
    expect(withSequence).toHaveBeenCalledTimes(1);
  });

  it('does not pop when it starts out hearted, or with Reduce Motion', async () => {
    await render(<HeartButton hearted onPress={jest.fn()} />);
    expect(withSequence).not.toHaveBeenCalled();

    jest.mocked(useReducedMotion).mockReturnValue(true);
    const result = await render(<HeartButton hearted={false} onPress={jest.fn()} />);
    await result.rerender(<HeartButton hearted onPress={jest.fn()} />);
    expect(screen.getByTestId('heart-filled')).toBeOnTheScreen();
    expect(withSequence).not.toHaveBeenCalled();
  });
});
