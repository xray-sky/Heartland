// Fisher-Yates shuffle into a new array. With 2 or more items the result never matches the
// input order: if the shuffle happens to land on it, the first two items are swapped.
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  if (result.length >= 2 && result.every((item, i) => item === items[i])) {
    [result[0], result[1]] = [result[1], result[0]];
  }
  return result;
}
