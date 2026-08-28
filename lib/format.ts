/** Presentation helpers shared by customer and admin UIs. */

const DUBAI = 'Asia/Dubai';

export function formatDateTime(value: Date | string, timezone = DUBAI): string {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatClock(value: Date | string, timezone = DUBAI): string {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

/** "12 min" / "1 h 04 min" — elapsed time for the admin active-orders board. */
export function formatElapsed(since: Date | string, now: Date = new Date()): string {
  const start = since instanceof Date ? since : new Date(since);
  const totalMinutes = Math.max(
    0,
    Math.floor((now.getTime() - start.getTime()) / 60000),
  );
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours} h ${String(minutes).padStart(2, '0')} min`;
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return count === 1 ? singular : (plural ?? `${singular}s`);
}

export function googleMapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^+0-9]/g, '')}`;
}
