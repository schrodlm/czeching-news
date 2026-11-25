// Renders markdown through the whole pipeline for the tests, as Astro does: a note at a path in a
// vault, its warnings caught instead of printed.
import { pathToFileURL } from 'node:url';
import { markdownToHtml } from 'satteri';
import type { EditionData } from './edition';
import { newsMarkdown } from './index';
import type { Vault } from './vault';

export const BASE = '/czeching_news/';

export interface Rendered {
  html: string;
  warnings: string[];
  edition: EditionData | undefined;
}

/** Renders `markdown` as the note `file` (`vydani/2026-11-25.md`, `temata/Name.md`) of `vault`. */
export async function render(markdown: string, { file = 'vydani/2026-11-25.md', vault }: { file?: string; vault: Vault }): Promise<Rendered> {
  const warnings: string[] = [];
  const result = await markdownToHtml(markdown, {
    ...newsMarkdown({ base: BASE, vault, report: (warning) => warnings.push(warning) }),
    fileURL: pathToFileURL(`/vault/${file}`),
    // What Astro seeds every render with; the edition's data lands in its front matter.
    data: { astro: { frontmatter: {}, headings: [], localImagePaths: new Set(), remoteImagePaths: new Set() } },
  });
  return { html: result.html, warnings, edition: result.data['edition'] as EditionData | undefined };
}
