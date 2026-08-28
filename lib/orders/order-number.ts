/**
 * Order number formatting — pure, so it can be unit tested without a database.
 *
 *   BON-20260828-00125
 *   │   │        └── zero-padded daily sequence
 *   │   └── date in the restaurant's local timezone
 *   └── fixed prefix
 */

export const ORDER_PREFIX = 'BON';

export function localDateStamp(date: Date, timezone: string): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(date).replace(/-/g, '');
  } catch {
    return date.toISOString().slice(0, 10).replace(/-/g, '');
  }
}

export function buildOrderNumber(stamp: string, sequence: number): string {
  return `${ORDER_PREFIX}-${stamp}-${String(sequence).padStart(5, '0')}`;
}

export function orderNumberPrefix(stamp: string): string {
  return `${ORDER_PREFIX}-${stamp}-`;
}
