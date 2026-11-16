import { router } from 'expo-router';
import { Alert } from 'react-native';

import { clearActiveHunt, getActiveHunt, setActiveHunt } from '@/lib/activeHunt';
import {
  AlreadyHuntingError,
  ApiError,
  GameRuleError,
  abandonHunt,
  beginHunt,
  sameUsername,
  type Hunt,
  type Session,
} from '@/lib/api';
import { handleUnauthorized } from '@/lib/authRedirect';

export const ALREADY_FOUND = "You've already found this spot";
export const OWN_SPOT = 'This is your own spot';

function openActiveHunt(id: number) {
  router.push(`/hunts/${id}`);
}

// The hunt the player is already on, if the app can tell. The server's reply names the hunt
// that was asked for (on main and on Ray's branch), so a different id there means the server
// has been fixed to name the active one; otherwise use the hunt this app started.
function huntInProgress(error: AlreadyHuntingError, requested: Hunt): number | null {
  if (error.activeLocationId !== requested.id) {
    return error.activeLocationId;
  }
  return getActiveHunt()?.id ?? null;
}

// "Start the hunt": POST /begin, then Active Hunt. Resolves once the player has moved on or
// seen a message, so the caller can show a loading state until then.
export async function startHunt(session: Session, hunt: Hunt, { retrying = false } = {}): Promise<void> {
  try {
    await beginHunt(session, hunt.id);
    setActiveHunt(hunt);
    openActiveHunt(hunt.id);
  } catch (caught) {
    if (handleUnauthorized(caught)) {
      return;
    }
    if (caught instanceof AlreadyHuntingError && !retrying) {
      offerResumeOrSwitch(session, hunt, huntInProgress(caught, hunt));
      return;
    }
    if (caught instanceof GameRuleError) {
      // 418 from /begin: already found, or (Ray's branch) the player's own spot.
      const own = sameUsername(hunt.submitter, session.username) || /own location/i.test(caught.message);
      Alert.alert(own ? OWN_SPOT : ALREADY_FOUND);
      return;
    }
    Alert.alert("Couldn't start this hunt", caught instanceof ApiError ? caught.message : undefined);
  }
}

function offerResumeOrSwitch(session: Session, hunt: Hunt, inProgressId: number | null) {
  const switchHunts = async () => {
    try {
      await abandonHunt(session);
    } catch (caught) {
      if (handleUnauthorized(caught)) {
        return;
      }
      // 418 = not on a hunt after all, so there's nothing to abandon. Anything else: stop.
      if (!(caught instanceof GameRuleError)) {
        Alert.alert("Couldn't abandon your other hunt", caught instanceof ApiError ? caught.message : undefined);
        return;
      }
    }
    clearActiveHunt();
    await startHunt(session, hunt, { retrying: true });
  };

  Alert.alert(
    "You're already on a hunt",
    inProgressId == null ? 'Abandon it to start this one?' : 'Resume it, or abandon it to start this one?',
    [
      { text: 'Cancel', style: 'cancel' },
      ...(inProgressId == null ? [] : [{ text: 'Resume', onPress: () => openActiveHunt(inProgressId) }]),
      { text: 'Abandon it and start this one', style: 'destructive' as const, onPress: () => void switchHunts() },
    ],
  );
}
