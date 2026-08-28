import { describe, expect, it } from 'vitest';
import { calculateTotals, lineTotal, meetsMinimumOrder } from '@/lib/orders/totals';
import { formatMoney, multiply, round2, sum, toNumber } from '@/lib/money';

describe('money helpers', () => {
  it('multiplies without floating point drift', () => {
    expect(multiply(1.5, 3)).toBe(4.5);
    expect(multiply(3.5, 3)).toBe(10.5);
    expect(multiply(0.1, 3)).toBe(0.3);
    expect(multiply(19.99, 7)).toBe(139.93);
  });

  it('sums without drift', () => {
    expect(sum([0.1, 0.2])).toBe(0.3);
    expect(sum([1.5, 1.5, 3.5])).toBe(6.5);
  });

  it('rounds to two decimals', () => {
    expect(round2(10.005)).toBe(10.01);
    expect(round2(10.004)).toBe(10);
  });

  it('reads Prisma Decimal-like values', () => {
    expect(toNumber({ toString: () => '23.00' })).toBe(23);
    expect(toNumber('1.50')).toBe(1.5);
    expect(toNumber(null)).toBe(0);
    expect(toNumber(undefined)).toBe(0);
  });

  it('formats AED', () => {
    expect(formatMoney(23)).toBe('AED 23.00');
    expect(formatMoney(1.5)).toBe('AED 1.50');
  });
});

describe('basket totals', () => {
  const basket = [
    { unitPrice: 23, quantity: 1 }, // Smash Burger
    { unitPrice: 9, quantity: 2 }, // French Fry ×2
    { unitPrice: 14, quantity: 1 }, // Avocado Juice
  ];

  it('computes line totals', () => {
    expect(lineTotal({ unitPrice: 9, quantity: 2 })).toBe(18);
  });

  it('adds up a basket with no fees and no VAT', () => {
    const totals = calculateTotals({
      lines: basket,
      deliveryFee: 0,
      vatEnabled: false,
      vatRate: 0.05,
    });
    expect(totals.subtotal).toBe(55);
    expect(totals.vatAmount).toBe(0);
    expect(totals.grandTotal).toBe(55);
    expect(totals.itemCount).toBe(4);
  });

  it('adds the delivery fee', () => {
    const totals = calculateTotals({
      lines: basket,
      deliveryFee: 10,
      vatEnabled: false,
      vatRate: 0.05,
    });
    expect(totals.grandTotal).toBe(65);
  });

  it('charges VAT on goods plus delivery, after discount', () => {
    const totals = calculateTotals({
      lines: basket,
      deliveryFee: 10,
      vatEnabled: true,
      vatRate: 0.05,
      discount: 5,
    });
    // (55 - 5 + 10) = 60 taxable, VAT 3.00, total 63.00
    expect(totals.discount).toBe(5);
    expect(totals.vatAmount).toBe(3);
    expect(totals.grandTotal).toBe(63);
  });

  it('never lets a discount exceed the subtotal', () => {
    const totals = calculateTotals({
      lines: [{ unitPrice: 10, quantity: 1 }],
      deliveryFee: 0,
      vatEnabled: false,
      vatRate: 0,
      discount: 999,
    });
    expect(totals.discount).toBe(10);
    expect(totals.grandTotal).toBe(0);
  });

  it('handles the cheapest items on the menu without rounding errors', () => {
    // Plain Parata 1.50 ×3 + Plain Naan 1.50 ×3 + Garlic Naan 3.50 ×1
    const totals = calculateTotals({
      lines: [
        { unitPrice: 1.5, quantity: 3 },
        { unitPrice: 1.5, quantity: 3 },
        { unitPrice: 3.5, quantity: 1 },
      ],
      deliveryFee: 0,
      vatEnabled: false,
      vatRate: 0,
    });
    expect(totals.subtotal).toBe(12.5);
  });

  it('checks the minimum order', () => {
    expect(meetsMinimumOrder(30, 30)).toBe(true);
    expect(meetsMinimumOrder(29.99, 30)).toBe(false);
    expect(meetsMinimumOrder(10, 0)).toBe(true);
  });
});
