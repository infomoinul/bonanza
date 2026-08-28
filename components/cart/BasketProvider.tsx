'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { calculateTotals, type OrderTotals } from '@/lib/orders/totals';

/**
 * Client-side basket.
 *
 * Persisted to localStorage so it survives navigation and a page refresh.
 * It stores only ids, quantities, notes and a *display* price — the server
 * re-prices every line from the database at checkout, so tampering with
 * localStorage cannot change what a customer is charged.
 */

const STORAGE_KEY = 'bonanza.basket.v1';
const MAX_QUANTITY = 50;

export interface BasketLine {
  key: string;
  menuItemId: string;
  variantId: string | null;
  itemNumber: number;
  name: string;
  nameBn: string | null;
  variantName: string | null;
  unitPrice: number;
  quantity: number;
  note: string;
  imageUrl: string | null;
}

export interface BasketFeeContext {
  deliveryFee: number;
  vatEnabled: boolean;
  vatRate: number;
}

interface BasketContextValue {
  lines: BasketLine[];
  itemCount: number;
  subtotal: number;
  ready: boolean;
  addLine: (line: Omit<BasketLine, 'key'>) => void;
  setQuantity: (key: string, quantity: number) => void;
  increment: (key: string) => void;
  decrement: (key: string) => void;
  setNote: (key: string, note: string) => void;
  removeLine: (key: string) => void;
  clear: () => void;
  totals: (fees: BasketFeeContext) => OrderTotals;
}

const BasketContext = createContext<BasketContextValue | null>(null);

function lineKey(menuItemId: string, variantId: string | null, note: string): string {
  return `${menuItemId}::${variantId ?? '-'}::${note.trim().toLowerCase()}`;
}

function isBasketLine(value: unknown): value is BasketLine {
  if (typeof value !== 'object' || value === null) return false;
  const line = value as Record<string, unknown>;
  return (
    typeof line.key === 'string' &&
    typeof line.menuItemId === 'string' &&
    typeof line.itemNumber === 'number' &&
    typeof line.name === 'string' &&
    typeof line.unitPrice === 'number' &&
    typeof line.quantity === 'number'
  );
}

function readStorage(): BasketLine[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isBasketLine).map((line) => ({
      ...line,
      variantId: line.variantId ?? null,
      nameBn: line.nameBn ?? null,
      variantName: line.variantName ?? null,
      imageUrl: line.imageUrl ?? null,
      note: typeof line.note === 'string' ? line.note : '',
      quantity: Math.min(Math.max(Math.round(line.quantity), 1), MAX_QUANTITY),
    }));
  } catch {
    return [];
  }
}

export function BasketProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<BasketLine[]>([]);
  const [ready, setReady] = useState(false);

  // Hydrate after mount so server and client markup match on first paint.
  useEffect(() => {
    setLines(readStorage());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Private browsing / quota exceeded — the basket simply won't persist.
    }
  }, [lines, ready]);

  // Keep multiple tabs in sync.
  useEffect(() => {
    function onStorage(event: StorageEvent): void {
      if (event.key === STORAGE_KEY) setLines(readStorage());
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addLine = useCallback((incoming: Omit<BasketLine, 'key'>) => {
    const key = lineKey(incoming.menuItemId, incoming.variantId, incoming.note);
    setLines((current) => {
      const existing = current.find((line) => line.key === key);
      if (existing) {
        return current.map((line) =>
          line.key === key
            ? {
                ...line,
                quantity: Math.min(line.quantity + incoming.quantity, MAX_QUANTITY),
                unitPrice: incoming.unitPrice,
              }
            : line,
        );
      }
      return [
        ...current,
        {
          ...incoming,
          key,
          quantity: Math.min(Math.max(incoming.quantity, 1), MAX_QUANTITY),
        },
      ];
    });
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    setLines((current) => {
      if (quantity <= 0) return current.filter((line) => line.key !== key);
      return current.map((line) =>
        line.key === key
          ? { ...line, quantity: Math.min(Math.round(quantity), MAX_QUANTITY) }
          : line,
      );
    });
  }, []);

  const increment = useCallback(
    (key: string) => {
      setLines((current) =>
        current.map((line) =>
          line.key === key
            ? { ...line, quantity: Math.min(line.quantity + 1, MAX_QUANTITY) }
            : line,
        ),
      );
    },
    [],
  );

  const decrement = useCallback((key: string) => {
    setLines((current) =>
      current
        .map((line) =>
          line.key === key ? { ...line, quantity: line.quantity - 1 } : line,
        )
        .filter((line) => line.quantity > 0),
    );
  }, []);

  const setNote = useCallback((key: string, note: string) => {
    setLines((current) =>
      current.map((line) =>
        line.key === key ? { ...line, note: note.slice(0, 200) } : line,
      ),
    );
  }, []);

  const removeLine = useCallback((key: string) => {
    setLines((current) => current.filter((line) => line.key !== key));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const value = useMemo<BasketContextValue>(() => {
    const itemCount = lines.reduce((total, line) => total + line.quantity, 0);
    const subtotal = calculateTotals({
      lines,
      deliveryFee: 0,
      vatEnabled: false,
      vatRate: 0,
    }).subtotal;

    return {
      lines,
      itemCount,
      subtotal,
      ready,
      addLine,
      setQuantity,
      increment,
      decrement,
      setNote,
      removeLine,
      clear,
      totals: (fees: BasketFeeContext) =>
        calculateTotals({
          lines,
          deliveryFee: fees.deliveryFee,
          vatEnabled: fees.vatEnabled,
          vatRate: fees.vatRate,
        }),
    };
  }, [
    lines,
    ready,
    addLine,
    setQuantity,
    increment,
    decrement,
    setNote,
    removeLine,
    clear,
  ]);

  return <BasketContext.Provider value={value}>{children}</BasketContext.Provider>;
}

export function useBasket(): BasketContextValue {
  const context = useContext(BasketContext);
  if (!context) {
    throw new Error('useBasket must be used inside <BasketProvider>');
  }
  return context;
}
