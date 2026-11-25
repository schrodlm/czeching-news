// The two collections, read from the Obsidian vault in content/: the editions (vydani/) and the
// topics (temata/). Strict schemas: a field in the wrong form, or a field the collection doesn't
// take, fails the build and names the file and the field. docs/content.md is the contract these
// schemas enforce; keep the two in step.
import { existsSync, readdirSync } from 'node:fs';
import { basename } from 'node:path';
import { defineCollection } from 'astro:content';
import type { Loader } from 'astro/loaders';
import { glob } from 'astro/loaders';
import { contentRoot } from './lib/content-root';
import { day, isDay, lang, line, strict, tags, text } from './lib/front-matter';
import { topicSlug } from './lib/slug';

export { contentRoot };

/** A note's name: its file name without `.md`, which is what an Obsidian wikilink names. */
const noteName = (file: string) => basename(file).replace(/\.md$/, '');

interface Loaded {
  id: string;
  file: string;
  data: Record<string, unknown>;
}

/**
 * Runs a check over a collection once its loader is done and fails the build with its message.
 * Checks that span a page and its file name, or several pages, can't live in the schema.
 */
function checked(loader: Loader, check: (pages: Loaded[]) => string[]): Loader {
  return {
    name: loader.name,
    load: async (context) => {
      // Start from an empty store on every build. Astro keeps each entry's rendered HTML between
      // builds and renders again only the files that changed, but a note's HTML also depends on
      // the other notes: a wikilink to a topic that was missing renders as plain text until that
      // topic exists, and a link to a heading takes its id from the note it points to. Rendering
      // everything again costs little at this size. (The dev server still re-renders only the
      // file that changed; restart it after adding or renaming a note.)
      context.store.clear();
      await loader.load(context);
      const loaded = context.store.values().map(({ id, filePath, data }) => ({ id, file: filePath ?? id, data }));
      const problems = check(loaded);
      if (problems.length > 0) throw new Error(`${context.collection}:\n  ${problems.join('\n  ')}`);
    },
  };
}

// Only the notes directly in the folder: the vault keeps nothing in subfolders, and a stray
// subfolder (an Obsidian attachment folder, say) should not turn into pages.
const notes = (folder: string, generateId: (name: string, entry: string) => string) =>
  glob({ pattern: '*.md', base: `${contentRoot}/${folder}`, generateId: ({ entry }) => generateId(noteName(entry), entry) });

/** An edition is named by its publication date, `2026-11-25.md`, and its id is that date. */
const vydani = defineCollection({
  loader: checked(
    notes('vydani', (name, entry) => {
      if (!isDay(name)) throw new Error(`vydani/${entry}: an edition is named by its date, YYYY-MM-DD.md`);
      return name;
    }),
    (pages) =>
      pages
        .filter(({ id, data }) => data['date'] !== id)
        .map(({ id, data }) => `vydani/${id}.md: date is "${String(data['date'])}", but the file is named ${id}.md`),
  ),
  schema: strict({ title: line, date: day, lang, description: line, tags }, 'an edition'),
});

/**
 * A topic is named by its Czech name, `Válka na Ukrajině.md`; its id is the slug of that name,
 * which is also its address, /temata/valka-na-ukrajine/. Its title must be the file name, so the
 * name a wikilink uses and the name the page shows are one.
 */
const temata = defineCollection({
  loader: checked(
    notes('temata', (name, entry) => {
      const slug = topicSlug(name);
      if (slug === '') throw new Error(`temata/${entry}: a topic's name must contain a letter or a digit`);
      return slug;
    }),
    (pages) => {
      const problems = pages
        .filter(({ file, data }) => data['title'] !== noteName(file))
        .map(({ file, data }) => `${basename(file)}: title is "${String(data['title'])}", but must be the file name, "${noteName(file)}"`);
      // Two names with one slug would share an address; the loader would silently keep one.
      const bySlug = new Map<string, string[]>();
      const folder = `${contentRoot}/temata`;
      const files = existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith('.md')) : [];
      for (const file of files) {
        const slug = topicSlug(noteName(file));
        bySlug.set(slug, [...(bySlug.get(slug) ?? []), file]);
      }
      for (const [slug, same] of bySlug) {
        if (same.length > 1) problems.push(`${same.join(', ')} share the address /temata/${slug}/; rename one`);
      }
      return problems;
    },
  ),
  schema: strict({ title: text, lang, description: line, tags }, 'a topic'),
});

export const collections = { vydani, temata };
