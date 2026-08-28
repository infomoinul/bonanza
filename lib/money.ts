/**
 * Money helpers. All amounts are AED.
 *
 * Prisma returns `Decimal` for `@db.Decimal` columns. Everything that crosses
 * into a React component is converted to a plain `number` first (Decimal
 * instances are not serialisable across the server/client boundary), so the
 * rule is: Decimal in the database, number in the app, formatted string in the
 * UI. Arithmetic is done in integer fils (1 AED = 100 fils) to avoid floating
 * point drift.
 */

export const CURRENCY = 'AED';

/** Anything Prisma may hand back for a Decimal column. */
export type DecimalLike = { toString(): string } | number | string | null | undefined;

export function toNumber(value: DecimalLike): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const parsed = Number(typeof value === 'string' ? value : value.toString());
  return Number.isFinite(parsed) ? parsed : 0;
}

/** AED -> integer fils. */
export function toFils(amount: number): number {
  return Math.round(amount * 100);
}

/** Integer fils -> AED. */
export function fromFils(fils: number): number {
  return Math.round(fils) / 100;
}

/** Round a money amount to 2 decimal places without float drift. */
export function round2(amount: number): number {
  return fromFils(toFils(amount));
}

export function multiply(unitPrice: number, quantity: number): number {
  return fromFils(toFils(unitPrice) * Math.round(quantity));
}

export function sum(amounts: number[]): number {
  return fromFils(amounts.reduce((total, amount) => total + toFils(amount), 0));
}

/** "AED 23.00" */
export function formatMoney(amount: DecimalLike, currency = CURRENCY): string {
  return `${currency} ${toNumber(amount).toFixed(2)}`;
}

/** "23.00" — for tables where the currency is in the column header. */
export function formatAmount(amount: DecimalLike): string {
  return toNumber(amount).toFixed(2);
}
