import { describe, expect, it } from 'vitest';
import {
  canAcceptOrders,
  formatHHMM,
  formatTime12h,
  getOpenState,
  localMinutesInZone,
  parseHHMM,
} from '@/lib/hours';

const DUBAI = 'Asia/Dubai'; // UTC+4, no daylight saving

/** Builds a UTC instant that is `hour:minute` local time in Dubai. */
function dubai(hour: number, minute = 0): Date {
  return new Date(Date.UTC(2026, 7, 28, hour - 4, minute));
}

describe('time helpers', () => {
  it('parses HH:MM', () => {
    expect(parseHHMM('11:00')).toBe(660);
    expect(parseHHMM('23:30')).toBe(1410);
    expect(parseHHMM('24:00')).toBeNull();
    expect(parseHHMM('bad')).toBeNull();
  });

  it('formats minutes back to HH:MM', () => {
    expect(formatHHMM(660)).toBe('11:00');
    expect(formatHHMM(1410)).toBe('23:30');
  });

  it('formats a 12-hour label', () => {
    expect(formatTime12h('11:00')).toBe('11:00 AM');
    expect(formatTime12h('23:30')).toBe('11:30 PM');
    expect(formatTime12h('00:15')).toBe('12:15 AM');
    expect(formatTime12h('12:00')).toBe('12:00 PM');
  });

  it('reads local minutes in the restaurant timezone', () => {
    expect(localMinutesInZone(dubai(14, 30), DUBAI)).toBe(14 * 60 + 30);
  });
});

describe('open / closed', () => {
  const hours = { openingTime: '11:00', closingTime: '23:30', timezone: DUBAI };

  it('is open during service', () => {
    expect(getOpenState(hours, dubai(12)).isOpen).toBe(true);
    expect(getOpenState(hours, dubai(23, 29)).isOpen).toBe(true);
  });

  it('is closed outside service', () => {
    expect(getOpenState(hours, dubai(10, 59)).isOpen).toBe(false);
    expect(getOpenState(hours, dubai(23, 30)).isOpen).toBe(false);
    expect(getOpenState(hours, dubai(3)).isOpen).toBe(false);
  });

  it('handles kitchens that run past midnight', () => {
    const overnight = { openingTime: '11:00', closingTime: '02:00', timezone: DUBAI };
    expect(getOpenState(overnight, dubai(23)).isOpen).toBe(true);
    expect(getOpenState(overnight, dubai(1)).isOpen).toBe(true);
    expect(getOpenState(overnight, dubai(3)).isOpen).toBe(false);
    expect(getOpenState(overnight, dubai(23)).overnight).toBe(true);
  });

  it('treats identical open and close times as 24 hours', () => {
    const always = { openingTime: '00:00', closingTime: '00:00', timezone: DUBAI };
    expect(getOpenState(always, dubai(4)).isOpen).toBe(true);
  });
});

describe('accepting orders', () => {
  const hours = { openingTime: '11:00', closingTime: '23:30', timezone: DUBAI };

  it('accepts when open and the switch is on', () => {
    const result = canAcceptOrders(hours, true, dubai(13));
    expect(result.accepting).toBe(true);
    expect(result.reason).toBeNull();
  });

  it('refuses when the admin switch is off, even during opening hours', () => {
    const result = canAcceptOrders(hours, false, dubai(13));
    expect(result.accepting).toBe(false);
    expect(result.reason).toMatch(/switched off/i);
  });

  it('refuses outside opening hours and says when it opens', () => {
    const result = canAcceptOrders(hours, true, dubai(9));
    expect(result.accepting).toBe(false);
    expect(result.reason).toMatch(/11:00 AM/);
  });
});
