/**
 * Opening-hours maths. Pure and timezone-aware so it can be unit tested and
 * gives the same answer on a Vercel server in the US as in the restaurant.
 */

export interface OpeningHours {
  /** "HH:mm" in the restaurant's local time. */
  openingTime: string;
  closingTime: string;
  /** IANA timezone, e.g. "Asia/Dubai". */
  timezone: string;
}

export interface OpenState {
  isOpen: boolean;
  /** Minutes since local midnight, for display/debugging. */
  localMinutes: number;
  /** Human string for "opens at" when currently closed. */
  nextOpeningTime: string;
  /** true when the closing time is past midnight (e.g. 11:00 -> 02:00). */
  overnight: boolean;
}

export function parseHHMM(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatHHMM(minutes: number): string {
  const normalized = ((minutes % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/** 13:45 -> "1:45 PM" */
export function formatTime12h(value: string): string {
  const minutes = parseHHMM(value);
  if (minutes === null) return value;
  const hours24 = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const suffix = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(mins).padStart(2, '0')} ${suffix}`;
}

/** Minutes since local midnight for `date` in `timezone`. */
export function localMinutesInZone(date: Date, timezone: string): number {
  try {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? '0');
    const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? '0');
    // Intl can render midnight as "24" in some locales/engines.
    return (hour % 24) * 60 + minute;
  } catch {
    return date.getUTCHours() * 60 + date.getUTCMinutes();
  }
}

export function getOpenState(hours: OpeningHours, now: Date = new Date()): OpenState {
  const open = parseHHMM(hours.openingTime);
  const close = parseHHMM(hours.closingTime);
  const localMinutes = localMinutesInZone(now, hours.timezone);

  if (open === null || close === null) {
    return {
      isOpen: false,
      localMinutes,
      nextOpeningTime: hours.openingTime,
      overnight: false,
    };
  }

  // Same opening and closing time is treated as "open 24 hours".
  if (open === close) {
    return {
      isOpen: true,
      localMinutes,
      nextOpeningTime: formatHHMM(open),
      overnight: false,
    };
  }

  const overnight = close < open;
  const isOpen = overnight
    ? localMinutes >= open || localMinutes < close
    : localMinutes >= open && localMinutes < close;

  return {
    isOpen,
    localMinutes,
    nextOpeningTime: formatHHMM(open),
    overnight,
  };
}

/** Combines opening hours with the admin's "Accept Online Orders" switch. */
export function canAcceptOrders(
  hours: OpeningHours,
  onlineOrderingEnabled: boolean,
  now: Date = new Date(),
): { accepting: boolean; reason: string | null; openState: OpenState } {
  const openState = getOpenState(hours, now);

  if (!onlineOrderingEnabled) {
    return {
      accepting: false,
      reason: 'Online ordering is temporarily switched off. Please call us to order.',
      openState,
    };
  }
  if (!openState.isOpen) {
    return {
      accepting: false,
      reason: `We are closed right now. We open at ${formatTime12h(hours.openingTime)}.`,
      openState,
    };
  }
  return { accepting: true, reason: null, openState };
}
