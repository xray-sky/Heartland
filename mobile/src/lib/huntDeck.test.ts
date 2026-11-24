import { huntStack } from '@/constants/theme';

import { deckReducer, initialDeck, swipeOutcome, type DeckState } from './huntDeck';

const ids = [1, 2, 3, 4, 5];
const count = ids.length;

function run(...actions: Parameters<typeof deckReducer>[1][]): DeckState {
  return actions.reduce(deckReducer, initialDeck);
}

describe('deckReducer', () => {
  it('next moves down the deck and wraps round', () => {
    const state = run(...Array(6).fill({ type: 'next', count }));
    expect(state.index).toBe(1);
    expect(state.back).toBe(6);
  });

  it('previous goes back through several cards, in reverse order', () => {
    let state = run({ type: 'next', count }, { type: 'next', count }, { type: 'next', count });
    expect(state.index).toBe(3);

    state = deckReducer(state, { type: 'previous', count });
    expect(state).toMatchObject({ index: 2, back: 2, lastMove: 'previous' });
    state = deckReducer(state, { type: 'previous', count });
    expect(state).toMatchObject({ index: 1, back: 1 });
    state = deckReducer(state, { type: 'previous', count });
    expect(state).toMatchObject({ index: 0, back: 0 });
  });

  it('previous does nothing at the start (the card bounces instead)', () => {
    expect(deckReducer(initialDeck, { type: 'previous', count })).toBe(initialDeck);
    const afterRoundTrip = run({ type: 'next', count }, { type: 'previous', count });
    expect(deckReducer(afterRoundTrip, { type: 'previous', count })).toBe(afterRoundTrip);
  });

  it('a single card stays put', () => {
    expect(deckReducer(initialDeck, { type: 'next', count: 1 })).toBe(initialDeck);
  });

  it('shuffle reorders the remaining cards, starting from the top one', () => {
    const state = run({ type: 'next', count }, { type: 'next', count });
    // random() = 0 always picks j = 0: [3,4,5,1,2] -> [4,5,1,2,3]
    const shuffled = deckReducer(state, { type: 'shuffle', ids, random: () => 0 });

    expect(shuffled.order).toEqual([4, 5, 1, 2, 3]);
    expect(shuffled).toMatchObject({ index: 0, back: 0, shuffles: 1, lastMove: 'shuffle' });
  });

  it.each([0, 0.3, 0.5, 0.99])('shuffle always changes the order (random = %d)', (value) => {
    const shuffled = deckReducer(initialDeck, { type: 'shuffle', ids: [1, 2], random: () => value });
    expect(shuffled.order).toEqual([2, 1]);
  });

  it('shuffle keeps every card exactly once', () => {
    const shuffled = deckReducer(initialDeck, { type: 'shuffle', ids });
    expect([...shuffled.order].sort()).toEqual(ids);
  });

  it('shuffle starts a fresh history', () => {
    const state = run({ type: 'next', count }, { type: 'shuffle', ids });
    expect(deckReducer(state, { type: 'previous', count })).toBe(state);
  });
});

describe('swipeOutcome', () => {
  const { swipeThreshold: threshold, minSwipeDistance: minimum } = huntStack;

  it('left is next, right is previous, once past the threshold', () => {
    expect(swipeOutcome(-(threshold + 1), 0)).toBe('next');
    expect(swipeOutcome(threshold + 1, 0)).toBe('previous');
    expect(swipeOutcome(-(threshold - 1), 0)).toBe('none');
  });

  it('counts a short quick flick', () => {
    expect(swipeOutcome(-40, -1000)).toBe('next');
    expect(swipeOutcome(40, 1000)).toBe('previous');
  });

  it('ignores tiny drags however fast', () => {
    expect(swipeOutcome(-(minimum - 1), -5000)).toBe('none');
  });

  it('a flick back the other way cancels', () => {
    expect(swipeOutcome(-(threshold + 20), 1500)).toBe('none');
  });
});
