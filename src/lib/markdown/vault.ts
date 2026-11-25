import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { markdownToMdast, type MdastNode } from 'satteri';
import { isDay } from '../front-matter';
import { headingIds, topicSlug } from '../slug';
import { FEATURES } from './features';

// What a wikilink can point to: the notes of the vault and the headings in each. A wikilink's
// target is a file name, so the pipeline reads the content folder itself; the collections can't be
// asked while the markdown renders, since rendering is part of loading them.

export interface Heading {
  /** The heading's text, as the reader sees it. */
  text: string;
  /** Its id on the note's page, by headingIds(). */
  id: string;
}

export interface EditionNote {
  date: string;
  /** 1-based position among all editions by date. */
  number: number;
  headings: Heading[];
}

export interface TopicNote {
  /** The file name without `.md`, which is the topic's title. */
  name: string;
  slug: string;
  headings: Heading[];
}

export interface Vault {
  /** By date. */
  editions: Map<string, EditionNote>;
  /** By name in lower case: Obsidian matches note names ignoring case. */
  topics: Map<string, TopicNote>;
}

/** The headings of a note, with the ids its page gives them. */
export function noteHeadings(markdown: string): Heading[] {
  const ids = headingIds();
  return headingTexts(markdownToMdast(markdown, { features: FEATURES, position: false })).map((text) => ({ text, id: ids(text) }));
}

/** The text of every heading in a tree, in document order. */
export function headingTexts(tree: MdastNode): string[] {
  const texts: string[] = [];
  const walk = (node: MdastNode) => {
    if (node.type === 'heading') texts.push(plainText(node).trim());
    else if ('children' in node) for (const child of node.children) walk(child as MdastNode);
  };
  walk(tree);
  return texts;
}

function plainText(node: MdastNode): string {
  if ('value' in node && typeof node.value === 'string' && (node.type === 'text' || node.type === 'inlineCode')) return node.value;
  if ('children' in node) return node.children.map((child) => plainText(child as MdastNode)).join('');
  return '';
}

/** Finds a heading by its text, ignoring case, as Obsidian does. */
export function findHeading(headings: readonly Heading[], text: string): Heading | undefined {
  const wanted = text.normalize('NFC').toLowerCase();
  return headings.find((heading) => heading.text.normalize('NFC').toLowerCase() === wanted);
}

// The headings of a file only change when the file does; a build renders every note, and each
// reads the whole vault, so the parse is kept per file and its modification time.
const parsed = new Map<string, { mtimeMs: number; headings: Heading[] }>();

function headingsOf(file: string): Heading[] {
  const { mtimeMs } = statSync(file);
  const known = parsed.get(file);
  if (known?.mtimeMs === mtimeMs) return known.headings;
  const headings = noteHeadings(readFileSync(file, 'utf8'));
  parsed.set(file, { mtimeMs, headings });
  return headings;
}

const notesIn = (folder: string) =>
  existsSync(folder)
    ? readdirSync(folder, { withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
        .map((entry) => entry.name.slice(0, -'.md'.length))
    : [];

/** Reads the vault in a content folder: the notes directly in vydani/ and temata/, as the collections do. */
export function readVault(dir: string): Vault {
  const dates = notesIn(join(dir, 'vydani')).filter(isDay).sort();
  const editions = new Map(
    dates.map((date, i) => [date, { date, number: i + 1, headings: headingsOf(join(dir, 'vydani', `${date}.md`)) }]),
  );
  const topics = new Map(
    notesIn(join(dir, 'temata')).map((name) => [
      name.toLowerCase(),
      { name, slug: topicSlug(name), headings: headingsOf(join(dir, 'temata', `${name}.md`)) },
    ]),
  );
  return { editions, topics };
}

/** A vault made from markdown in memory, for tests: `{ 'vydani/2026-11-22': '…', 'temata/Name': '…' }`. */
export function vaultOf(notes: Record<string, string>): Vault {
  const entries = Object.entries(notes);
  const dates = entries.map(([path]) => path.replace(/^vydani\//, '')).filter(isDay).sort();
  const editions = new Map(
    dates.map((date, i) => [date, { date, number: i + 1, headings: noteHeadings(notes[`vydani/${date}`]!) }]),
  );
  const topics = new Map(
    entries
      .filter(([path]) => path.startsWith('temata/'))
      .map(([path, markdown]) => {
        const name = path.slice('temata/'.length);
        return [name.toLowerCase(), { name, slug: topicSlug(name), headings: noteHeadings(markdown) }];
      }),
  );
  return { editions, topics };
}
