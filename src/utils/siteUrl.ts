const SITE_NAME = 'BurgerTime';
const SITE_AUTHOR_NAME = 'Sean Loyless';

const SITE_AUTHOR_SAME_AS = [
  'https://seanloyless.com',
  'https://www.linkedin.com/in/seanloyless/',
  'https://github.com/sloyless',
  'https://www.instagram.com/CrudeBaron',
] as const;

export const DEFAULT_SITE_ORIGIN = 'https://burgertime.app';

export type SiteAuthor = {
  name: string;
  /** Profile / about page that identifies the author. */
  url: string;
  sameAs: readonly string[];
};

/** Canonical site origin for meta tags and share URLs. Override with `NEXT_PUBLIC_SITE_URL`. */
export function getSiteOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/$/, '');
  }
  return DEFAULT_SITE_ORIGIN;
}

export function getSiteName(): string {
  return SITE_NAME;
}

/** Build an absolute URL for meta tags (og:image, og:url, canonical). */
export function toAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }

  const path = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${getSiteOrigin()}${path}`;
}

/** Review author for structured data and article meta tags. */
export function getSiteAuthor(): SiteAuthor {
  return {
    name: SITE_AUTHOR_NAME,
    url: toAbsoluteUrl('/about'),
    sameAs: SITE_AUTHOR_SAME_AS,
  };
}

/** schema.org Person author per Google article / review author guidelines. */
export function buildSiteAuthorSchema(): Record<string, unknown> {
  const author = getSiteAuthor();
  return {
    '@type': 'Person',
    name: author.name,
    url: author.url,
    sameAs: [...author.sameAs],
  };
}
