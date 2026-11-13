import { clampSpotTitle, isValidSpotTitle, SPOT_TITLE_MAX, spotTitleLength } from './spotTitle';

// 👨‍👩‍👧 = man + ZWJ + woman + ZWJ + girl: 5 code points, 8 UTF-16 units, 1 grapheme.
const FAMILY = '👨‍👩‍👧';

describe('spotTitle', () => {
  it('matches the backend column (VARCHAR(32))', () => {
    expect(SPOT_TITLE_MAX).toBe(32);
  });

  it('counts code points of the trimmed title', () => {
    expect(spotTitleLength('  Gas Works  ')).toBe(9);
    expect(spotTitleLength('🌉')).toBe(1);
    expect(spotTitleLength(FAMILY)).toBe(5);
  });

  it('requires 1 to 32 code points after trimming', () => {
    expect(isValidSpotTitle('')).toBe(false);
    expect(isValidSpotTitle(' \n\t ')).toBe(false);
    expect(isValidSpotTitle('a')).toBe(true);
    expect(isValidSpotTitle('a'.repeat(32))).toBe(true);
    expect(isValidSpotTitle('a'.repeat(33))).toBe(false);
    // 7 × 5 = 35 code points: Postgres would reject it even though it shows as 7 glyphs.
    expect(isValidSpotTitle(FAMILY.repeat(7))).toBe(false);
  });

  it('clamps input to 32 code points without splitting surrogate pairs', () => {
    expect(clampSpotTitle('a'.repeat(40))).toBe('a'.repeat(32));
    const clamped = clampSpotTitle('🌉'.repeat(40));
    expect(Array.from(clamped)).toHaveLength(32);
    expect(clamped).toBe('🌉'.repeat(32));
  });

  it('drops leading whitespace but keeps inner and trailing spaces while typing', () => {
    expect(clampSpotTitle('   Gas ')).toBe('Gas ');
  });
});
