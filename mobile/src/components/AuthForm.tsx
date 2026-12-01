import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/PressableScale';
import { ApiError } from '@/lib/api';
import { colors, fontSizes, fonts, radii, spacing } from '@/constants/theme';

type Props = {
  mode: 'login' | 'signup';
  onSubmit: (username: string, password: string) => Promise<void>;
  onSwitch: () => void;
};

export function AuthForm({ mode, onSubmit, onSwitch }: Props) {
  const insets = useSafeAreaInsets();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const isLogin = mode === 'login';

  async function handleSubmit() {
    if (submitting) {
      return;
    }
    if (!username.trim() || !password) {
      setError('Enter a username and password to continue.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(username.trim(), password);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
      testID="auth-background">
      {/* White status bar text on the maroon background. */}
      <StatusBar style="light" />
      {/* Fills the whole screen edge to edge; the content is centred in what's left inside the
          safe area, so it fits any screen height and scrolls if it doesn't. */}
      <ScrollView
        style={styles.scroll}
        testID="auth-scroll"
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl },
        ]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.branding}>
          <Text style={styles.brand}>Heartland</Text>
          <Text style={styles.tagline}>Snap a shot, share the love</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.fields}>
            <View style={styles.field}>
              <Text style={styles.label}>Username or email</Text>
              <TextInput
                accessibilityLabel="Username or email"
                autoCapitalize="none"
                autoCorrect={false}
                onChangeText={setUsername}
                placeholder={isLogin ? 'Enter username or email' : 'Enter Username or email'}
                placeholderTextColor={colors.placeholder}
                style={styles.input}
                value={username}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                accessibilityLabel="Password"
                autoCapitalize="none"
                onChangeText={setPassword}
                placeholder={isLogin ? 'Enter password' : 'Password'}
                placeholderTextColor={colors.placeholder}
                secureTextEntry
                style={styles.input}
                value={password}
              />
            </View>
            {isLogin && <Text style={styles.link}>Forgot password?</Text>}
          </View>

          {error != null && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}

          <PressableScale
            accessibilityRole="button"
            accessibilityState={{ busy: submitting }}
            haptic="impact"
            disabled={submitting}
            onPress={handleSubmit}
            style={({ pressed }) => [styles.submit, pressed && styles.pressed, submitting && styles.disabled]}>
            {submitting ? (
              <ActivityIndicator color={colors.maroon} />
            ) : (
              <Text style={styles.submitText}>{isLogin ? 'Log in' : 'Create Account'}</Text>
            )}
          </PressableScale>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <PressableScale accessibilityRole="link" onPress={onSwitch}>
            <Text style={styles.link}>{isLogin ? 'New here? Sign up' : 'Have an account? Log in'}</Text>
          </PressableScale>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.maroon,
  },
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: 48,
  },
  branding: {
    alignItems: 'center',
    gap: spacing.md,
  },
  brand: {
    fontFamily: fonts.heading,
    fontSize: 35,
    color: colors.white,
  },
  tagline: {
    fontFamily: fonts.heading,
    fontSize: 17,
    color: colors.white,
    textAlign: 'center',
  },
  form: {
    width: '100%',
    gap: spacing.lg,
  },
  fields: {
    gap: spacing.md,
  },
  field: {
    gap: spacing.sm,
  },
  label: {
    fontSize: fontSizes.subtitle,
    fontWeight: '600',
    color: colors.white,
  },
  input: {
    height: 56,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: radii.pill,
    backgroundColor: colors.inputBackground,
    color: colors.white,
    fontSize: 16,
  },
  link: {
    color: colors.white,
    fontSize: fontSizes.subtitle,
    fontWeight: '600',
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
  error: {
    color: colors.white,
    fontSize: fontSizes.subtitle,
    fontWeight: '600',
  },
  submit: {
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.white,
  },
  submitText: {
    color: colors.maroon,
    fontSize: 16,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.7,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.divider,
  },
  dividerText: {
    color: colors.placeholder,
    fontSize: 12,
  },
});
