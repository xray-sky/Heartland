import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

import { SegmentedToggle } from './SegmentedToggle';

const OPTIONS = [
  { value: 'spots', label: 'Your Spots' },
  { value: 'finds', label: 'Your Finds' },
] as const;

type Value = (typeof OPTIONS)[number]['value'];

function selected(label: string) {
  return screen.getByRole('button', { name: label }).props.accessibilityState?.selected;
}

describe('SegmentedToggle', () => {
  it('marks only the current value as selected', async () => {
    await render(<SegmentedToggle options={OPTIONS} value="spots" onChange={jest.fn()} />);

    expect(selected('Your Spots')).toBe(true);
    expect(selected('Your Finds')).toBe(false);
  });

  it('ticks when the choice changes, but not when the current one is pressed again', async () => {
    jest.mocked(Haptics.selectionAsync).mockClear();
    await render(<SegmentedToggle options={OPTIONS} value="spots" onChange={jest.fn()} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Your Spots' }));
    expect(Haptics.selectionAsync).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Your Finds' }));
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
  });

  it('reports the pressed option', async () => {
    const onChange = jest.fn();
    await render(<SegmentedToggle options={OPTIONS} value="spots" onChange={onChange} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Your Finds' }));
    expect(onChange).toHaveBeenCalledWith('finds');
  });

  it('moves the selection when used as a controlled input', async () => {
    function Harness() {
      const [value, setValue] = useState<Value>('spots');
      return <SegmentedToggle options={OPTIONS} value={value} onChange={setValue} />;
    }
    await render(<Harness />);

    await fireEvent.press(screen.getByRole('button', { name: 'Your Finds' }));
    expect(selected('Your Finds')).toBe(true);
    expect(selected('Your Spots')).toBe(false);
  });
});
