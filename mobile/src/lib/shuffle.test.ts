import { shuffle } from '@/lib/shuffle';

describe('shuffle', () => {
  it('keeps every item exactly once and leaves the input alone', () => {
    const input = [1, 2, 3, 4, 5];
    const result = shuffle(input);
    expect([...result].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });

  it('follows Fisher-Yates for the given random numbers', () => {
    // i=2: j=floor(0*3)=0 → [c,b,a]; i=1: j=floor(0.99*2)=1 → unchanged.
    const values = [0, 0.99];
    expect(shuffle(['a', 'b', 'c'], () => values.shift()!)).toEqual(['c', 'b', 'a']);
  });

  it('always changes the order when there are 2 or more items', () => {
    // random → 0.999 picks j=i every time, which would leave the order as it was.
    expect(shuffle([1, 2], () => 0.999)).toEqual([2, 1]);
    expect(shuffle([1, 2, 3], () => 0.999)).toEqual([2, 1, 3]);
  });

  it('handles 0 and 1 items', () => {
    expect(shuffle([])).toEqual([]);
    expect(shuffle(['only'])).toEqual(['only']);
  });
});
