import { satteri } from '@astrojs/markdown-satteri';
import { defineConfig } from 'astro/config';
import { contentRoot } from './src/lib/content-root.ts';
import { newsMarkdown } from './src/lib/markdown/index.ts';

// Served by GitHub Pages as a project site, below /czeching-news/. Pages build their links from
// import.meta.env.BASE_URL; links written in the content get the base from the markdown pipeline
// (see docs/content.md).
const base = '/czeching-news/';

export default defineConfig({
  site: 'https://schrodlm.github.io',
  base,
  // Every page is a folder (/vydani/2026-11-25/), as GitHub Pages serves it.
  trailingSlash: 'always',
  markdown: {
    // The vault's markdown, rendered as docs/html.md describes: wikilinks resolved against the
    // vault, the Protiargumenty callout, an edition's sections and stories (src/lib/markdown/).
    processor: satteri(newsMarkdown({ base, contentDir: contentRoot })),
  },
});
