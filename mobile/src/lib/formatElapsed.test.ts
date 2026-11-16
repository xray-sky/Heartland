import { formatElapsed } from './formatElapsed';

describe('formatElapsed', () => {
  it.each([
    [0, '0s'],
    [45, '45s'],
    [59.6, '1m 00s'],
    [125, '2m 05s'],
    [3599, '59m 59s'],
    [3600, '1h 00m'],
    [3725, '1h 02m'],
    [-3, '0s'],
  ])('%p seconds → %p', (seconds, expected) => {
    expect(formatElapsed(seconds)).toBe(expected);
  });
});
