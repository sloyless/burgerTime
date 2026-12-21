import { type NextRequest, NextResponse } from 'next/server';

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

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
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
