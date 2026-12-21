import { getBurgerPath } from 'utils/burgerPaths';
import { toAbsoluteUrl } from 'utils/siteUrl';
import type { ServerBurger } from 'utils/serverBurger';
import { serverBurgerToBurger } from 'utils/serverBurger';

const STATIC_PATHS = ['/', '/reviews', '/about'];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function urlNode(path: string, lastmod?: string): string {
  const lastmodNode = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : '';
  return `  <url>\n    <loc>${escapeXml(toAbsoluteUrl(path))}</loc>${lastmodNode}\n  </url>`;
}

export function buildSitemapXml(burgers: ServerBurger[]): string {
  const reviews = burgers
    .map((burger) => ({
      path: getBurgerPath(serverBurgerToBurger(burger)),
      lastmod: burger.timestamp
        ? new Date(burger.timestamp.seconds * 1000).toISOString().slice(0, 10)
        : undefined,
    }))
    .sort((a, b) => a.path.localeCompare(b.path));

  const nodes = [
    ...STATIC_PATHS.map((path) => urlNode(path)),
    ...reviews.map(({ path, lastmod }) => urlNode(path, lastmod)),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${nodes.join('\n')}\n</urlset>\n`;
}
