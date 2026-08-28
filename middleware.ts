import { NextResponse, type NextRequest } from 'next/server';

/**
 * Edge middleware — a cheap first gate only.
 *
 * It cannot talk to Postgres, so it merely checks that a session cookie is
 * present before letting a request reach /admin or /account. The REAL
 * authorization happens server-side in `requireAdmin()` / `requireUser()`
 * inside each layout, action and route handler. Never rely on this file alone.
 *
 * It also rejects cross-origin POSTs to server actions and API routes, which
 * is the CSRF defence that complements the SameSite=Lax session cookie.
 */

const SESSION_COOKIE = 'bonanza_session';
const PROTECTED_PREFIXES = ['/admin', '/account', '/checkout', '/orders'];

export function middleware(request: NextRequest): NextResponse {
  const { pathname, origin } = request.nextUrl;

  // ---- CSRF: mutating requests must be same-origin -----------------------
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const requestOrigin = request.headers.get('origin');
    if (requestOrigin && requestOrigin !== origin) {
      return new NextResponse('Cross-origin request blocked', { status: 403 });
    }
  }

  // ---- Auth gate ----------------------------------------------------------
  const needsSession = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (needsSession && !request.cookies.get(SESSION_COOKIE)) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Everything except Next internals and static assets.
     */
    '/((?!_next/static|_next/image|favicon.ico|images/|uploads/).*)',
  ],
};
