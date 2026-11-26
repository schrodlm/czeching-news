import { basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Data } from 'satteri';
import { isDay } from '../front-matter';
import { readVault, type Vault } from './vault';

// What every plugin of one render needs to know: which note it is rendering, the vault around it,
// the site's base path, and the warnings so far. Made once per render and kept in the render's
// data bag, which Sätteri shares between all plugins and across the mdast → hast boundary.

export interface PipelineOptions {
  /** The site's base path, `/czeching-news/`: astro.config's `base`, or `import.meta.env.BASE_URL`. */
  base: string;
  /** The vault's folder (src/lib/content-root.ts), read on every render. */
  contentDir?: string;
  /** A vault given outright, for tests; it wins over `contentDir`. */
  vault?: Vault;
  /** Where warnings go once a note is rendered; console.warn by default. */
  report?: (warning: string) => void;
}

export type NoteKind = 'edition' | 'topic' | 'other';

export interface NewsContext {
  kind: NoteKind;
  /** The note's name: an edition's date, a topic's name; for any other file its name. */
  name: string;
  /** The note as warnings name it, `vydani/2026-11-24.md`. */
  file: string;
  vault: Vault;
  /** With a slash at either end. */
  base: string;
  warnings: string[];
  report: (warning: string) => void;
  warn: (message: string) => void;
}

const KEY = 'czechingNews';

/** Which note a file is: an edition is a dated file in vydani/, a topic a file in temata/. */
export function noteOf(fileURL: URL | undefined): Pick<NewsContext, 'kind' | 'name' | 'file'> {
  if (!fileURL) return { kind: 'other', name: '', file: '(markdown)' };
  const path = fileURLToPath(fileURL);
  const name = basename(path).replace(/\.md$/, '');
  const folder = basename(dirname(path));
  const file = `${folder}/${basename(path)}`;
  if (folder === 'vydani' && isDay(name)) return { kind: 'edition', name, file };
  if (folder === 'temata') return { kind: 'topic', name, file };
  return { kind: 'other', name, file };
}

/** The base path with a slash at either end, so `${base}vydani/…` is always right. */
export function normalBase(base: string): string {
  return `/${base.replace(/^\/+|\/+$/g, '')}/`.replace(/^\/\/$/, '/');
}

/** The render's context, made on first use from the plugin's options and the file being rendered. */
export function newsContext(data: Data, fileURL: URL | undefined, options: PipelineOptions): NewsContext {
  const known = data[KEY] as NewsContext | undefined;
  if (known) return known;
  const note = noteOf(fileURL);
  const warnings: string[] = [];
  const context: NewsContext = {
    ...note,
    vault: options.vault ?? readVault(options.contentDir ?? '.'),
    base: normalBase(options.base),
    warnings,
    report: options.report ?? ((warning) => console.warn(`[czeching_news] ${warning}`)),
    warn: (message) => warnings.push(`${note.file}: ${message}`),
  };
  data[KEY] = context;
  return context;
}
