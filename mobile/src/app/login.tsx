import { router } from 'expo-router';

import { AuthForm } from '@/components/AuthForm';
import { login } from '@/lib/api';
import { setSession } from '@/lib/session';

export default function LoginScreen() {
  async function handleLogin(username: string, password: string) {
    const session = await login(username, password);
    setSession(session);
    router.replace('/(tabs)');
  }

  return <AuthForm mode="login" onSubmit={handleLogin} onSwitch={() => router.push('/signup')} />;
}
