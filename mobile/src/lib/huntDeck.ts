import { useCallback, useReducer } from 'react';

import { huntStack } from '@/constants/theme';
import type { Hunt } from '@/data/mockHunts';
import { shuffle } from '@/lib/shuffle';

// Which way a card was swiped off.
export type SwipeDirection = 'left' | 'right';

// The Nearby Hunts card deck, as a ring of hunts with a history.
// - next: the top card is swiped off (either way) to the back of the ring; the following one
//   comes up.
// - previous: undoes a next (the "previous card" button). `history` records which way each
//   card left, so the player can go back through several cards, and each one comes back in
//   from the side it left. Not past where they started (or last shuffled).
// - shuffle: reorders the cards from the top one onwards, and starts a fresh history.
export type DeckState = {
  // Hunt ids in deck order. Hunts not in it (e.g. loaded later) keep their place at the end.
  order: number[];
  // Position of the top card in the ordered hunts.
  index: number;
  // Which way each card still undoable was swiped, oldest first.
  history: SwipeDirection[];
  // Bumped on every shuffle, so the stack can play its riffle.
  shuffles: number;
  // The top card was just brought back, from this side. null otherwise.
  returnedFrom: SwipeDirection | null;
};

export type DeckAction =
  | { type: 'next'; count: number; direction: SwipeDirection }
  | { type: 'previous'; count: number }
  | { type: 'shuffle'; ids: number[]; random?: () => number };

// Shown under the stack until there's a card to go back to (then the previous-card button
// takes its place).
export const SWIPE_HINT = 'swipe ↔ to see next';

export const initialDeck: DeckState = { order: [], index: 0, history: [], shuffles: 0, returnedFrom: null };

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
      return {
        ...state,
        index: (state.index + 1) % action.count,
        history: [...state.history, action.direction],
        returnedFrom: null,
      };

    case 'previous': {
      if (action.count < 2 || state.history.length === 0) {
        return state;
      }
      return {
        ...state,
        index: (state.index - 1 + action.count) % action.count,
        history: state.history.slice(0, -1),
        returnedFrom: state.history[state.history.length - 1],
      };
    }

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
        history: [],
        shuffles: state.shuffles + 1,
        returnedFrom: null,
      };
    }
  }
}

// Which way a released horizontal swipe throws the card, or 'none' if it springs back. Uses the
// drag so far plus a velocity projection, so a short quick flick counts as well as a long drag.
export function swipeOutcome(translationX: number, velocityX: number): SwipeDirection | 'none' {
  'worklet';
  if (Math.abs(translationX) < huntStack.minSwipeDistance) {
    return 'none';
  }
  const projected = translationX + velocityX * huntStack.velocityProjection;
  // A flick back the other way at the end cancels the swipe.
  if (Math.sign(projected) !== Math.sign(translationX) || Math.abs(projected) < huntStack.swipeThreshold) {
    return 'none';
  }
  return translationX < 0 ? 'left' : 'right';
}

// Deck state for a screen. `hunts` are the visible hunts in their original order.
export function useHuntDeck(hunts: Hunt[]) {
  const [deck, dispatch] = useReducer(deckReducer, initialDeck);
  const ordered = inOrder(hunts, deck.order);
  const count = ordered.length;
  // Hunts can reload with fewer entries; keep the index on the deck.
  const topIndex = count === 0 ? 0 : deck.index % count;
  const ids = ordered.map((hunt) => hunt.id).join(',');

  const next = useCallback((direction: SwipeDirection) => dispatch({ type: 'next', count, direction }), [count]);
  const previous = useCallback(() => dispatch({ type: 'previous', count }), [count]);
  const shuffleDeck = useCallback(() => {
    const current = ids === '' ? [] : ids.split(',').map(Number);
    dispatch({ type: 'shuffle', ids: current });
  }, [ids]);

  return {
    hunts: ordered,
    topIndex,
    top: ordered[topIndex] as Hunt | undefined,
    canGoBack: deck.history.length > 0 && count > 1,
    // The top card was just brought back, and from which side.
    returnedFrom: deck.returnedFrom,
    shuffles: deck.shuffles,
    next,
    previous,
    shuffle: shuffleDeck,
  };
}
