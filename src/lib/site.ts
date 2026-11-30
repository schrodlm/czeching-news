// What every page shares: the site's name, the addresses of its pages and the main nav. Every
// internal address goes through link(), so the site works below its base path, /czeching-news/.

export const NAME = 'czeching_news';
export const DESCRIPTION = 'Denní přehled zpráv z Česka a ze světa, psaný umělou inteligencí.';
/** Where readers report a mistake; the about page and the footer point here. */
export const ISSUES = 'https://github.com/schrodlm/czeching-news/issues';
/** My personal site, which this project hangs off; an outside address, so link() leaves it alone. */
export const HOME = 'https://schrodlm.github.io/';

/** `/vydani/2026-11-25/` → `/czeching-news/vydani/2026-11-25/`. Other sites' addresses pass through. */
export function withBase(path: string, base: string): string {
  if (!path.startsWith('/') || path.startsWith('//')) return path;
  return base.replace(/\/+$/, '') + path;
}

export const link = (path: string) => withBase(path, import.meta.env.BASE_URL);

export const editionPath = (date: string) => `/vydani/${date}/`;
export const topicPath = (slug: string) => `/temata/${slug}/`;

/** The four places of the nav. Archiv is not a page of its own but the front page's archive. */
export type Section = 'Dnes' | 'Archiv' | 'Témata' | 'O projektu';

export const NAV: { name: Section; path: string }[] = [
  { name: 'Dnes', path: '/' },
  { name: 'Archiv', path: '/#archiv' },
  { name: 'Témata', path: '/temata/' },
  { name: 'O projektu', path: '/o-projektu/' },
];
