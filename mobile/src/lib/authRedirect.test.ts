import { router } from 'expo-router';

import { ApiError, GameRuleError, NotFoundError } from '@/lib/api';
import { handleUnauthorized, redirectToLogin } from '@/lib/authRedirect';
import { getSession, setSession } from '@/lib/session';

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));

const session = { username: 'Tester', sessionId: 'test-session', expires: '2099-01-01T00:00:00Z' };

beforeEach(() => {
  jest.mocked(router.replace).mockClear();
  setSession(session);
});

describe('handleUnauthorized', () => {
  it('clears the session and goes to Login on a 401', () => {
    expect(handleUnauthorized(new ApiError('Session expired for uid 4', 401))).toBe(true);

    expect(getSession()).toBeNull();
    expect(router.replace).toHaveBeenCalledWith('/login');
  });

  it.each([
    ['a network failure', new ApiError('Unable to connect', 0)],
    ['a 404', new NotFoundError('Keep looking')],
    ['a 418', new GameRuleError('not searching')],
    ['a 500', new ApiError('boom', 500)],
    ['a non-API error', new Error('boom')],
  ])('leaves %s alone', (_label, error) => {
    expect(handleUnauthorized(error)).toBe(false);

    expect(getSession()).toEqual(session);
    expect(router.replace).not.toHaveBeenCalled();
  });
});

describe('redirectToLogin', () => {
  it('clears the session and goes to Login', () => {
    redirectToLogin();

    expect(getSession()).toBeNull();
    expect(router.replace).toHaveBeenCalledWith('/login');
  });
});
