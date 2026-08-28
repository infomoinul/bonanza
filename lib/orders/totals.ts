import { multiply, round2, sum } from '@/lib/money';

/**
 * Basket / order arithmetic. Pure so it can be unit tested and so the client
 * preview and the server-authoritative calculation use exactly the same code.
 * The server ALWAYS recomputes from database prices — the client total is only
 * ever a display value.
 */

export interface PricedLine {
  unitPrice: number;
  quantity: number;
}

export interface TotalsInput {
  lines: PricedLine[];
  deliveryFee: number;
  vatEnabled: boolean;
  /** 0.05 for 5%. */
  vatRate: number;
  discount?: number;
}

export interface OrderTotals {
  subtotal: number;
  deliveryFee: number;
  vatRate: number;
  vatAmount: number;
  discount: number;
  grandTotal: number;
  itemCount: number;
}

export function lineTotal(line: PricedLine): number {
  return multiply(line.unitPrice, line.quantity);
}

export function calculateTotals(input: TotalsInput): OrderTotals {
  const subtotal = sum(input.lines.map(lineTotal));
  const discount = round2(Math.min(Math.max(input.discount ?? 0, 0), subtotal));
  const deliveryFee = round2(Math.max(input.deliveryFee, 0));
  const vatRate = input.vatEnabled ? Math.max(input.vatRate, 0) : 0;

  // VAT is charged on goods after discount plus the delivery fee, which is how
  // UAE VAT applies to a delivered food order.
  const taxableBase = round2(subtotal - discount + deliveryFee);
  const vatAmount = round2(taxableBase * vatRate);
  const grandTotal = round2(taxableBase + vatAmount);

  return {
    subtotal,
    deliveryFee,
    vatRate,
    vatAmount,
    discount,
    grandTotal,
    itemCount: input.lines.reduce((count, line) => count + line.quantity, 0),
  };
}

export function meetsMinimumOrder(subtotal: number, minimumOrder: number): boolean {
  return round2(subtotal) >= round2(minimumOrder);
}
