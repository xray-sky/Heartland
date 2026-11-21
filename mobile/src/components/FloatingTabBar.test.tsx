import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

import { FloatingTabBar } from './FloatingTabBar';

const TABS = [
  { key: 'index-key', name: 'index', label: 'Discover' },
  { key: 'post-key', name: 'post', label: 'Post' },
  { key: 'ranks-key', name: 'ranks', label: 'Ranks' },
];

// Builds the props the Tabs navigator would normally pass, with `activeIndex` as the focused tab.
function makeProps(activeIndex: number): BottomTabBarProps {
  const descriptors = Object.fromEntries(
    TABS.map((tab) => [tab.key, { options: { title: tab.label } }]),
  ) as unknown as BottomTabBarProps['descriptors'];

  return {
    state: { index: activeIndex, routes: TABS.map(({ key, name }) => ({ key, name })) },
    descriptors,
    emitter: { emit: jest.fn(() => ({ defaultPrevented: false })) } as unknown as BottomTabBarProps['emitter'],
    navigateToTab: jest.fn(),
    insets: { top: 0, right: 0, bottom: 0, left: 0 },
  };
}

describe('FloatingTabBar', () => {
  it('shows every tab label', async () => {
    await render(<FloatingTabBar {...makeProps(0)} />);

    for (const tab of TABS) {
      expect(screen.getByText(tab.label)).toBeOnTheScreen();
    }
  });

  it('navigates when an inactive tab is pressed', async () => {
    const props = makeProps(0);
    await render(<FloatingTabBar {...props} />);

    for (const tab of TABS.slice(1)) {
      await fireEvent.press(screen.getByRole('tab', { name: tab.label }));
      expect(props.navigateToTab).toHaveBeenCalledWith(tab.key);
    }
    expect(props.navigateToTab).toHaveBeenCalledTimes(TABS.length - 1);
  });

  it('does not navigate when the active tab is pressed', async () => {
    const props = makeProps(0);
    await render(<FloatingTabBar {...props} />);

    await fireEvent.press(screen.getByRole('tab', { name: TABS[0].label }));
    expect(props.navigateToTab).not.toHaveBeenCalled();
  });

  it('ticks (selection haptic) only when switching to a different tab', async () => {
    jest.mocked(Haptics.selectionAsync).mockClear();
    await render(<FloatingTabBar {...makeProps(0)} />);

    await fireEvent.press(screen.getByRole('tab', { name: 'Discover' }));
    expect(Haptics.selectionAsync).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('tab', { name: 'Ranks' }));
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
  });

  it('no haptic when a listener prevents the switch', async () => {
    jest.mocked(Haptics.selectionAsync).mockClear();
    const props = makeProps(0);
    jest.mocked(props.emitter.emit).mockReturnValue({ defaultPrevented: true } as never);
    await render(<FloatingTabBar {...props} />);

    await fireEvent.press(screen.getByRole('tab', { name: 'Post' }));
    expect(props.navigateToTab).not.toHaveBeenCalled();
    expect(Haptics.selectionAsync).not.toHaveBeenCalled();
  });

  it('keeps the selected state in step when the active tab changes', async () => {
    const view = await render(<FloatingTabBar {...makeProps(0)} />);
    await view.rerender(<FloatingTabBar {...makeProps(2)} />);

    expect(screen.getByRole('tab', { name: 'Ranks' }).props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByRole('tab', { name: 'Discover' }).props.accessibilityState).toEqual({ selected: false });
  });
});
