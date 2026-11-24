import { useCallback, useReducer } from 'react';

import { huntStack } from '@/constants/theme';
import type { Hunt } from '@/data/mockHunts';
import { shuffle } from '@/lib/shuffle';

// The Nearby Hunts card deck, as a ring of hunts with a "back" history.
// - next: the top card goes to the back of the ring, the following one comes up.
// - previous: undoes a next. `back` counts how many nexts can be undone, so the player can go
//   back through several cards, but not past where they started (or last shuffled).
// - shuffle: reorders the cards from the top one onwards, and starts a fresh history.
export type DeckState = {
  // Hunt ids in deck order. Hunts not in it (e.g. loaded later) keep their place at the end.
  order: number[];
  // Position of the top card in the ordered hunts.
  index: number;
  // How many cards the player can go back through.
  back: number;
  // Bumped on every shuffle, so the stack can play its riffle.
  shuffles: number;
  // What happened last, so the stack knows how to animate the new top card.
  lastMove: 'next' | 'previous' | 'shuffle' | null;
};

export type DeckAction =
  | { type: 'next'; count: number }
  | { type: 'previous'; count: number }
  | { type: 'shuffle'; ids: number[]; random?: () => number };

// Shown under the stack on Discover and Nearby Hunts.
export const SWIPE_HINT = 'Swipe left for next, right to go back';

export const initialDeck: DeckState = { order: [], index: 0, back: 0, shuffles: 0, lastMove: null };

// Puts hunts in the order of `order` (hunt ids). Hunts not in it keep their place at the end.
export function inOrder(hunts: Hunt[], order: number[]): Hunt[] {
  const rank = (hunt: Hunt) => {
    const index = order.indexOf(hunt.id);
    return index === -1 ? order.length : index;
  };
  return [...hunts].sort((a, b) => rank(a) - rank(b));
}

export function deckReducer(state: DeckState, action: DeckAction): DeckState {
  switch (action.type) {
    case 'next':
      if (action.count < 2) {
        return state;
      }
      return { ...state, index: (state.index + 1) % action.count, back: state.back + 1, lastMove: 'next' };

    case 'previous':
      if (action.count < 2 || state.back === 0) {
        return state;
      }
      return {
        ...state,
        index: (state.index - 1 + action.count) % action.count,
        back: state.back - 1,
        lastMove: 'previous',
      };

    case 'shuffle': {
      const { ids } = action;
      if (ids.length < 2) {
        return state;
      }
      // The top card and the ones after it, wrapping round: the cards still to come.
      const index = state.index % ids.length;
      const remaining = [...ids.slice(index), ...ids.slice(0, index)];
      return {
        order: shuffle(remaining, action.random),
        index: 0,
        back: 0,
        shuffles: state.shuffles + 1,
        lastMove: 'shuffle',
      };
    }
  }
}

export type SwipeOutcome = 'next' | 'previous' | 'none';

// What a released horizontal swipe means. Left = next, right = previous. Uses the drag so far
// plus a velocity projection, so a short quick flick counts as well as a long slow drag.
export function swipeOutcome(translationX: number, velocityX: number): SwipeOutcome {
  'worklet';
  if (Math.abs(translationX) < huntStack.minSwipeDistance) {
    return 'none';
  }
  const projected = translationX + velocityX * huntStack.velocityProjection;
  // A flick back the other way at the end cancels the swipe.
  if (Math.sign(projected) !== Math.sign(translationX) || Math.abs(projected) < huntStack.swipeThreshold) {
    return 'none';
  }
  return translationX < 0 ? 'next' : 'previous';
}

// Deck state for a screen. `hunts` are the visible hunts in their original order.
export function useHuntDeck(hunts: Hunt[]) {
  const [deck, dispatch] = useReducer(deckReducer, initialDeck);
  const ordered = inOrder(hunts, deck.order);
  const count = ordered.length;
  // Hunts can reload with fewer entries; keep the index on the deck.
  const topIndex = count === 0 ? 0 : deck.index % count;
  const ids = ordered.map((hunt) => hunt.id).join(',');

  const next = useCallback(() => dispatch({ type: 'next', count }), [count]);
  const previous = useCallback(() => dispatch({ type: 'previous', count }), [count]);
  const shuffleDeck = useCallback(() => {
    const current = ids === '' ? [] : ids.split(',').map(Number);
    dispatch({ type: 'shuffle', ids: current });
  }, [ids]);

  return {
    hunts: ordered,
    topIndex,
    top: ordered[topIndex] as Hunt | undefined,
    canGoBack: deck.back > 0 && count > 1,
    // The top card was just brought back with a right swipe.
    returning: deck.lastMove === 'previous',
    shuffles: deck.shuffles,
    next,
    previous,
    shuffle: shuffleDeck,
  };
}
