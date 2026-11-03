import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { getSession } from '@/lib/session';

export default function MeScreen() {
  const username = getSession()?.username ?? 'Unknown user';

  return (
    <Screen>
      <ScreenTitle title={username} />
    </Screen>
  );
}
