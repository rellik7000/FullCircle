import { createContext, ReactNode, useCallback, useContext, useMemo, useReducer } from 'react';
import { Alert, Platform } from 'react-native';

import type { MenuItem } from '@/lib/types';

export type CartLine = { item: MenuItem; qty: number };
type State = { businessId: string | null; lines: CartLine[] };
type Action =
  | { type: 'add'; businessId: string; item: MenuItem }
  | { type: 'decrement'; itemId: string }
  | { type: 'clear' };

const EMPTY: State = { businessId: null, lines: [] };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'add': {
      // Like Uber Eats: one business per cart. Adding from another business starts fresh.
      const lines = state.businessId === action.businessId ? state.lines : [];
      const existing = lines.find((l) => l.item.id === action.item.id);
      return {
        businessId: action.businessId,
        lines: existing
          ? lines.map((l) => (l === existing ? { ...l, qty: l.qty + 1 } : l))
          : [...lines, { item: action.item, qty: 1 }],
      };
    }
    case 'decrement': {
      const lines = state.lines
        .map((l) => (l.item.id === action.itemId ? { ...l, qty: l.qty - 1 } : l))
        .filter((l) => l.qty > 0);
      return { businessId: lines.length ? state.businessId : null, lines };
    }
    case 'clear':
      return EMPTY;
  }
}

type CartValue = {
  businessId: string | null;
  lines: CartLine[];
  count: number;
  subtotalCents: number;
  addItem: (businessId: string, item: MenuItem) => void;
  decrement: (itemId: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, EMPTY);

  const addItem = useCallback(
    (businessId: string, item: MenuItem) => {
      const add = () => dispatch({ type: 'add', businessId, item });
      if (state.businessId && state.businessId !== businessId) {
        const msg = 'Your cart has items from another business. Start a new cart instead?';
        if (Platform.OS === 'web') {
          if (window.confirm(msg)) add();
          return;
        }
        Alert.alert('Start a new cart?', msg, [
          { text: 'Keep current cart', style: 'cancel' },
          { text: 'Start new cart', style: 'destructive', onPress: add },
        ]);
        return;
      }
      add();
    },
    [state.businessId],
  );

  const value = useMemo<CartValue>(
    () => ({
      businessId: state.businessId,
      lines: state.lines,
      count: state.lines.reduce((n, l) => n + l.qty, 0),
      subtotalCents: state.lines.reduce((sum, l) => sum + l.item.priceCents * l.qty, 0),
      addItem,
      decrement: (itemId) => dispatch({ type: 'decrement', itemId }),
      clear: () => dispatch({ type: 'clear' }),
    }),
    [state, addItem],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
