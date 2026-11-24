import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colors, spacing } from '@/constants/theme';

import { AuthForm } from './AuthForm';

// A phone with a notch and a home indicator.
const metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

async function renderLogin() {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <AuthForm mode="login" onSubmit={jest.fn()} onSwitch={jest.fn()} />
    </SafeAreaProvider>,
  );
}

function background() {
  return StyleSheet.flatten(screen.getByTestId('auth-background').props.style);
}

describe('AuthForm', () => {
  it('fills the screen with maroon, with no border or rounded corners', async () => {
    await renderLogin();
    const style = background();

    expect(style).toMatchObject({ flex: 1, backgroundColor: colors.maroon });
    expect(style.borderWidth).toBeUndefined();
    expect(style.borderRadius).toBeUndefined();
  });

  it('keeps the content inside the safe area and centres it', async () => {
    await renderLogin();
    const scroll = screen.getByTestId('auth-scroll');
    const content = StyleSheet.flatten(scroll.props.contentContainerStyle);

    expect(content).toMatchObject({
      flexGrow: 1,
      justifyContent: 'center',
      paddingTop: metrics.insets.top + spacing.xl,
      paddingBottom: metrics.insets.bottom + spacing.xl,
    });
  });
});
