// What the pages take from the pipeline besides the HTML (docs/html.md, "Data for pages"). The
// pipeline works an edition's data out while it renders the edition (edition.ts) and leaves it in
// the render's front matter; this module fetches it from there, so the pages never parse HTML.
import { type CollectionEntry, render } from 'astro:content';
import type { EditionData } from './edition';
import { EDITION_DATA } from './keys';

export type { EditionData } from './edition';

// The front page, the topic pages and the feed ask for every edition's data; one render each is
// enough. The key holds the entry's digest, so the dev server sees an edited edition anew.
const cache = new Map<string, Promise<EditionData>>();

/**
 * The data of one edition. Cheap to call again for the same entry: the front page, the topic
 * pages and the feed call it for every edition, so the result is cached per entry id.
 */
export function editionData(entry: CollectionEntry<'vydani'>): Promise<EditionData> {
  const key = `${entry.id}:${entry.digest ?? ''}`;
  let data = cache.get(key);
  if (!data) {
    data = load(entry);
    cache.set(key, data);
  }
  return data;
}

async function load(entry: CollectionEntry<'vydani'>): Promise<EditionData> {
  const { remarkPluginFrontmatter } = await render(entry);
  const stored = remarkPluginFrontmatter[EDITION_DATA] as EditionData | undefined;
  if (!stored) throw new Error(`vydani/${entry.id}.md: the markdown pipeline left no edition data; is astro.config's markdown processor newsMarkdown()?`);
  // The data went through Astro's content store as JSON: `stories` must be the very objects in
  // `sections` again, as RenderedEdition promises.
  const sections = stored.sections.map((section) => ({ ...section, stories: section.stories.map((story) => ({ ...story })) }));
  return { ...stored, sections, stories: sections.flatMap((section) => section.stories) };
}
