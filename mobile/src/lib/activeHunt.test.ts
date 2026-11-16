import { findHunt, mockNearbyResponse, setNearbyResponse } from '@/data/mockHunts';
import { clearActiveHunt, findStartedHunt, getActiveHunt, setActiveHunt } from '@/lib/activeHunt';
import { clearSession, setSession } from '@/lib/session';

const hunt = { id: 77, name: 'Far away', photoUri: '', hearts: 0, submitter: 'sam' };

beforeEach(() => {
  setSession({ username: 'tester', sessionId: 's', expires: '2099-01-01T00:00:00Z' });
  setNearbyResponse(null);
});
afterEach(() => clearSession());

describe('active hunt', () => {
  it('remembers the hunt started, and forgets it as active after verify/abandon', () => {
    setActiveHunt(hunt);
    expect(getActiveHunt()).toBe(hunt);

    clearActiveHunt();
    expect(getActiveHunt()).toBeNull();
    // Still findable, so Found It can show it.
    expect(findStartedHunt('77')).toBe(hunt);
  });

  it('is cleared on sign-out', () => {
    setActiveHunt(hunt);
    clearSession();

    expect(getActiveHunt()).toBeNull();
    expect(findStartedHunt('77')).toBeUndefined();
  });
});

describe('findHunt', () => {
  it('returns undefined with no /nearby response, instead of falling back to mock data', () => {
    expect(findHunt('31')).toBeUndefined();
  });

  it('finds hunts in the last /nearby response, completed ones included', () => {
    setNearbyResponse(mockNearbyResponse);

    expect(findHunt('31')?.name).toBe('Down under');
    expect(findHunt('12')?.name).toBe('West Point Light');
  });

  it('finds a started hunt that is no longer in /nearby', () => {
    setNearbyResponse(mockNearbyResponse);
    setActiveHunt(hunt);

    expect(findHunt('77')).toBe(hunt);
  });
});
