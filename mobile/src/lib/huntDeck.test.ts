import { huntStack } from '@/constants/theme';

import { deckReducer, initialDeck, swipeOutcome, type DeckAction, type DeckState } from './huntDeck';

const ids = [1, 2, 3, 4, 5];
const count = ids.length;
const left: DeckAction = { type: 'next', count, direction: 'left' };
const right: DeckAction = { type: 'next', count, direction: 'right' };
const back: DeckAction = { type: 'previous', count };

function run(...actions: DeckAction[]): DeckState {
  return actions.reduce(deckReducer, initialDeck);
}

describe('deckReducer', () => {
  it('a swipe either way moves down the deck, and it wraps round', () => {
    const state = run(left, right, left, right, left, right);
    expect(state.index).toBe(1);
    expect(state.history).toHaveLength(6);
  });

  it('previous goes back through several cards, each from the side it left', () => {
    let state = run(left, right, left);
    expect(state.index).toBe(3);

    state = deckReducer(state, back);
    expect(state).toMatchObject({ index: 2, returnedFrom: 'left' });
    state = deckReducer(state, back);
    expect(state).toMatchObject({ index: 1, returnedFrom: 'right' });
    state = deckReducer(state, back);
    expect(state).toMatchObject({ index: 0, returnedFrom: 'left', history: [] });
  });

  it('previous does nothing at the top of the stack', () => {
    expect(deckReducer(initialDeck, back)).toBe(initialDeck);
    const roundTrip = run(left, back);
    expect(deckReducer(roundTrip, back)).toBe(roundTrip);
  });

  it('a swipe after going back clears the "returned" flag', () => {
    expect(run(left, back, right).returnedFrom).toBeNull();
  });

  it('a single card stays put', () => {
    expect(deckReducer(initialDeck, { type: 'next', count: 1, direction: 'left' })).toBe(initialDeck);
  });

  it('shuffle reorders the remaining cards, starting from the top one', () => {
    const state = run(left, right);
    // random() = 0 always picks j = 0: [3,4,5,1,2] -> [4,5,1,2,3]
    const shuffled = deckReducer(state, { type: 'shuffle', ids, random: () => 0 });

    expect(shuffled.order).toEqual([4, 5, 1, 2, 3]);
    expect(shuffled).toMatchObject({ index: 0, history: [], shuffles: 1, returnedFrom: null });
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
    const state = run(left, { type: 'shuffle', ids });
    expect(deckReducer(state, back)).toBe(state);
  });
});

describe('swipeOutcome', () => {
  const { swipeThreshold: threshold, minSwipeDistance: minimum } = huntStack;

  it('throws the card the way it was swiped, once past the threshold', () => {
    expect(swipeOutcome(-(threshold + 1), 0)).toBe('left');
    expect(swipeOutcome(threshold + 1, 0)).toBe('right');
    expect(swipeOutcome(-(threshold - 1), 0)).toBe('none');
  });

  it('counts a short quick flick', () => {
    expect(swipeOutcome(-40, -1000)).toBe('left');
    expect(swipeOutcome(40, 1000)).toBe('right');
  });

  it('ignores tiny drags however fast', () => {
    expect(swipeOutcome(-(minimum - 1), -5000)).toBe('none');
  });

  it('a flick back the other way cancels', () => {
    expect(swipeOutcome(-(threshold + 20), 1500)).toBe('none');
  });
});
