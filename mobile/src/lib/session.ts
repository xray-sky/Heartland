import { resetHunts } from '@/lib/activeHunt';
import type { Session } from '@/lib/api';

let currentSession: Session | null = null;

export function getSession(): Session | null {
  return currentSession;
}

export function setSession(session: Session): void {
  currentSession = session;
}

export function clearSession(): void {
  currentSession = null;
  // The next player mustn't see this one's hunts.
  resetHunts();
}
