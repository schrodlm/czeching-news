// The two ways the site turns a name into part of an address. docs/content.md states both rules;
// the markdown pipeline and the pages must use these functions, never a slug of their own, or a
// wikilink and the page it points to stop agreeing.
import GithubSlugger, { slug as githubSlug } from 'github-slugger';

/**
 * The slug of a topic's page, made from the topic's name (its file name):
 * `Válka na Ukrajině` → `valka-na-ukrajine`. Lowercase ASCII, so the address survives being
 * pasted anywhere; diacritics are dropped, everything that isn't a letter or digit joins words.
 */
export function topicSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * The id of one heading, by GitHub's rule, which keeps accents: `Česko` → `česko`. This is the
 * anchor `[[2026-11-25#Česko]]` points to. For the ids of a whole page use `headingIds`, which
 * also numbers repeats the way GitHub does.
 */
export function headingId(text: string): string {
  return githubSlug(text);
}

/**
 * Hands out heading ids for one page in document order: a heading that repeats an earlier one
 * gets `-1`, `-2`… as on GitHub. Make one per rendered page.
 */
export function headingIds(): (text: string) => string {
  const slugger = new GithubSlugger();
  return (text) => slugger.slug(text);
}
