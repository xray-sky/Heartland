import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { StyleSheet, Text } from 'react-native';
import { useReducedMotion, withSpring, withTiming } from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { motion } from '@/constants/theme';

import { PressableScale } from './PressableScale';

// The official mock, with Reduce Motion switchable per test and the animation builders spied
// on. (The mock's shared values reset every render, so the scale can't be read off the style;
// the tests check what each press asks Reanimated to animate to instead.)
jest.mock('react-native-reanimated', () => {
  const mock = jest.requireActual('react-native-reanimated/mock');
  return {
    ...mock,
    __esModule: true,
    default: mock.default,
    useReducedMotion: jest.fn(() => false),
    withTiming: jest.fn((toValue: number) => toValue),
    withSpring: jest.fn((toValue: number) => toValue),
  };
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useReducedMotion).mockReturnValue(false);
});

describe('PressableScale', () => {
  it('shrinks to pressScale while held and springs back on release', async () => {
    await render(<PressableScale role="button" accessibilityLabel="Go" onPress={jest.fn()} />);

    await fireEvent(screen.getByRole('button', { name: 'Go' }), 'pressIn');
    expect(withTiming).toHaveBeenCalledWith(
      motion.pressScale,
      expect.objectContaining({ duration: motion.durations.pressIn }),
    );

    await fireEvent(screen.getByRole('button', { name: 'Go' }), 'pressOut');
    expect(withSpring).toHaveBeenCalledWith(1, motion.spring);
  });

  it('plays a selection haptic by default, and calls onPress', async () => {
    const onPress = jest.fn();
    await render(<PressableScale role="button" accessibilityLabel="Go" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Go' }));
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('plays a light impact for haptic="impact", and nothing for haptic="none"', async () => {
    await render(
      <>
        <PressableScale role="button" accessibilityLabel="Primary" haptic="impact" onPress={jest.fn()} />
        <PressableScale role="button" accessibilityLabel="Quiet" haptic="none" onPress={jest.fn()} />
      </>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Primary' }));
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);

    jest.clearAllMocks();
    await fireEvent.press(screen.getByRole('button', { name: 'Quiet' }));
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
    expect(Haptics.selectionAsync).not.toHaveBeenCalled();
  });

  it('does nothing when disabled: no haptic, no scale, no onPress', async () => {
    const onPress = jest.fn();
    await render(<PressableScale role="button" accessibilityLabel="Go" haptic="impact" disabled onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Go' });

    await fireEvent(button, 'pressIn');
    expect(withTiming).not.toHaveBeenCalled();
    await fireEvent.press(button);
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
    expect(onPress).not.toHaveBeenCalled();
  });

  it('with Reduce Motion on, skips the scale but keeps the haptic', async () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);
    await render(<PressableScale role="button" accessibilityLabel="Go" haptic="impact" onPress={jest.fn()} />);

    await fireEvent(screen.getByRole('button', { name: 'Go' }), 'pressIn');
    await fireEvent(screen.getByRole('button', { name: 'Go' }), 'pressOut');
    expect(withTiming).not.toHaveBeenCalled();
    expect(withSpring).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Go' }));
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  });

  it('still presses when haptics are unsupported (rejects or throws)', async () => {
    const onPress = jest.fn();
    jest.mocked(Haptics.selectionAsync).mockRejectedValueOnce(new Error('UnavailabilityError'));
    jest.mocked(Haptics.impactAsync).mockImplementationOnce(() => {
      throw new Error('no native module');
    });
    await render(
      <>
        <PressableScale role="button" accessibilityLabel="Rejects" onPress={onPress} />
        <PressableScale role="button" accessibilityLabel="Throws" haptic="impact" onPress={onPress} />
      </>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Rejects' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Throws' }));
    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it('passes the pressed state to a style callback', async () => {
    await render(
      <PressableScale
        role="button"
        accessibilityLabel="Go"
        onPress={jest.fn()}
        style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}>
        <Text>Go</Text>
      </PressableScale>,
    );
    const opacity = () => StyleSheet.flatten(screen.getByRole('button', { name: 'Go' }).props.style).opacity;

    expect(opacity()).toBe(1);
    await fireEvent(screen.getByRole('button', { name: 'Go' }), 'pressIn');
    expect(opacity()).toBe(0.5);
  });
});

describe('Button haptics', () => {
  it('primary buttons tap (impact); secondary and cream buttons tick (selection)', async () => {
    await render(
      <>
        <Button label="Start the hunt" onPress={jest.fn()} />
        <Button label="Shuffle" variant="secondary" onPress={jest.fn()} />
        <Button label="log out" variant="cream" size="xl" onPress={jest.fn()} />
      </>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Start the hunt' }));
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.selectionAsync).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Shuffle' }));
    await fireEvent.press(screen.getByRole('button', { name: 'log out' }));
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(2);
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  });

  it('an explicit haptic overrides the variant default', async () => {
    await render(<Button label="♡ Heart it" variant="secondary" haptic="impact" onPress={jest.fn()} />);

    await fireEvent.press(screen.getByRole('button', { name: '♡ Heart it' }));
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.selectionAsync).not.toHaveBeenCalled();
  });
});
