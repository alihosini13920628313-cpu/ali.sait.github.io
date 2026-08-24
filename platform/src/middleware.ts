import { NextResponse, type NextRequest } from 'next/server';

/**
 * Edge middleware — the outermost security layer.
 * Session validation itself happens in the Node runtime (layouts / route handlers),
 * because it needs database access. Here we do cheap, universal checks.
 */
const SESSION_COOKIES = ['__Host-kavosh_session', 'kavosh_session'];

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const hasSession = SESSION_COOKIES.some((c) => req.cookies.has(c));

  // Fast redirect for protected areas (deep authorization still re-checked server-side)
  if (!hasSession && (pathname.startsWith('/dashboard') || pathname.startsWith('/secure-control-area'))) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  const res = NextResponse.next();

  // Never let admin or account pages be cached or indexed by intermediaries
  if (pathname.startsWith('/secure-control-area') || pathname.startsWith('/dashboard')) {
    res.headers.set('Cache-Control', 'private, no-store, max-age=0');
    res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  }

  // Cross-origin isolation-friendly defaults
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.headers.set('X-Frame-Options', 'SAMEORIGIN');

  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|og.svg|manifest.webmanifest|sw.js).*)'],
};
