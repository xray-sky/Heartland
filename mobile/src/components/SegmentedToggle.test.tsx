import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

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
