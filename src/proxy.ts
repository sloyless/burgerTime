import { type NextRequest, NextResponse } from 'next/server';

import { getSiteOrigin } from 'utils/siteUrl';

/**
 * App Hosting also serves the site at its own *.hosted.app address. Search
 * engines should only see burgertime.app, so that address redirects there.
 */
const DEFAULT_HOST = /\.hosted\.app$/i;

function hostsOf(request: NextRequest): string[] {
  return ['host', 'x-forwarded-host']
    .map((name) => request.headers.get(name)?.split(',')[0].trim())
    .filter((host): host is string => Boolean(host))
    .map((host) => host.replace(/:\d+$/, ''));
}

/** Every host the request names must be the default one, so a request for burgertime.app can never redirect to itself. */
function isDefaultHostRequest(request: NextRequest): boolean {
  const hosts = hostsOf(request);
  return hosts.length > 0 && hosts.every((host) => DEFAULT_HOST.test(host));
}

/**
 * Bots scan every site for PHP, WordPress and leaked config files. This site
 * has none of those, so answer such paths with an empty 404 before any page
 * renders. The 404 may be cached, so a repeat probe can be answered by the CDN.
 */
const PROBE_PATTERNS = [
  // Server-side scripts and backups: /index.php, /db.sql, /config.bak
  /\.(php\d?|phtml|asp|aspx|jsp|cgi|pl|sql|bak|old|ini|log|sh|ya?ml)$/i,
  // .php in the middle of a path: /index.php/foo
  /\.php\d?\//i,
  // WordPress and other common CMS or admin tools
  /^\/(wp-|wordpress|xmlrpc|phpmyadmin|pma|cgi-bin|vendor\/|admin\.)/i,
  // Dotfiles and dot-folders (/.env, /.git/config), except /.well-known
  /\/\.(?!well-known\/)/,
];

/**
 * TEMPORARY: shows which host headers App Hosting passes on, so the default
 * host redirect above can be fixed. Only answers `?debug-hosts=1`, and is
 * never cached. Remove once the redirect works.
 */
const DEBUG_HOST_HEADERS = [
  'host',
  'x-forwarded-host',
  'forwarded',
  'x-forwarded-proto',
  'x-fah-original-host',
  'x-original-host',
];

function debugHostsResponse(request: NextRequest): NextResponse {
  const seen: Record<string, string | null> = {
    'nextUrl.host': request.nextUrl.host,
  };
  for (const name of DEBUG_HOST_HEADERS) {
    seen[name] = request.headers.get(name);
  }
  // Any other header that mentions a host, in case it has another name.
  for (const [name, value] of request.headers) {
    if (name in seen) continue;
    if (/host|forward|origin/i.test(name)) seen[name] = value;
  }
  return NextResponse.json(seen, {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (request.nextUrl.searchParams.get('debug-hosts') === '1') {
    return debugHostsResponse(request);
  }
  if (isDefaultHostRequest(request)) {
    return NextResponse.redirect(`${getSiteOrigin()}${pathname}${search}`, 301);
  }
  if (PROBE_PATTERNS.some((pattern) => pattern.test(pathname))) {
    return new NextResponse(null, {
      status: 404,
      headers: { 'Cache-Control': 'public, max-age=86400' },
    });
  }
  return NextResponse.next();
}

export const config = {
  // Skip Next's own static files and the Firebase auth pages.
  matcher: ['/((?!_next/static|_next/image|__/auth|favicon).*)'],
};
