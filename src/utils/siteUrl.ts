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

/**
 * WebSite and Organization for the home page. Google reads the WebSite name
 * as the site name it shows in results.
 */
export function buildHomePageSchema(): Record<string, unknown> {
  const home = toAbsoluteUrl('/');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${home}#website`,
        name: SITE_NAME,
        url: home,
        inLanguage: 'en-US',
        publisher: { '@id': `${home}#organization` },
      },
      {
        '@type': 'Organization',
        '@id': `${home}#organization`,
        name: SITE_NAME,
        url: home,
        logo: { '@type': 'ImageObject', url: toAbsoluteUrl('/logo.png') },
        founder: buildSiteAuthorSchema(),
      },
    ],
  };
}

/** The about page is the author's profile: every review's author links to it. */
export function buildAboutPageSchema(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: toAbsoluteUrl('/about'),
    mainEntity: buildSiteAuthorSchema(),
  };
}
