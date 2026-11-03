import { router } from 'expo-router';

import { AuthForm } from '@/components/AuthForm';
import { createAccount } from '@/lib/api';
import { setSession } from '@/lib/session';

export default function SignupScreen() {
  async function handleSignup(username: string, password: string) {
    const session = await createAccount(username, password);
    setSession(session);
    router.replace('/(tabs)');
  }

  return <AuthForm mode="signup" onSubmit={handleSignup} onSwitch={() => router.replace('/login')} />;
}
