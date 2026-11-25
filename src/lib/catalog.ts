// Everything the pages list, read once from the collections and the markdown pipeline: the
// editions with their numbers and data, and the stories that link to each topic. The pages build
// every list from here and never parse an edition's HTML (docs/html.md, "Data for pages").
import { getCollection, type CollectionEntry } from 'astro:content';
import type { StoryInfo } from './edition-model';
import { newestFirst, numbering } from './editions';
import { editionData, type EditionData } from './markdown/data';

export interface Edition {
  entry: CollectionEntry<'vydani'>;
  /** The date, YYYY-MM-DD: also the id and the address. */
  date: string;
  /** The edition number, 1 for the oldest. */
  no: number;
  data: EditionData;
}

/** Every edition, the newest first, with its number and its data. */
export async function editions(): Promise<Edition[]> {
  const entries = await getCollection('vydani');
  const numbers = numbering(entries);
  return Promise.all(
    newestFirst(entries).map(async (entry) => ({ entry, date: entry.id, no: numbers.get(entry.id)!, data: await editionData(entry) })),
  );
}

/** A story where it appeared: for a topic's backlinks. */
export interface Appearance {
  edition: Edition;
  story: StoryInfo;
}

/** The stories that link to each topic, by topic slug, the newest edition first. */
export function storiesByTopic(all: Edition[]): Map<string, Appearance[]> {
  const byTopic = new Map<string, Appearance[]>();
  for (const edition of all) {
    for (const story of edition.data.stories) {
      for (const slug of story.topics) byTopic.set(slug, [...(byTopic.get(slug) ?? []), { edition, story }]);
    }
  }
  return byTopic;
}

/** The topics by name, A to Z the Czech way (Č after C, Š after S). */
export async function topics(): Promise<CollectionEntry<'temata'>[]> {
  return (await getCollection('temata')).sort((a, b) => a.data.title.localeCompare(b.data.title, 'cs'));
}
