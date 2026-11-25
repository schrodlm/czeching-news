import { defineConfig } from 'astro/config';

// Served by GitHub Pages as a project site, below /czeching_news/. Pages build their links from
// import.meta.env.BASE_URL; links written in the content get the base from the markdown pipeline
// (see docs/content.md).
export default defineConfig({
  site: 'https://schrodlm.github.io',
  base: '/czeching_news/',
  // Every page is a folder (/vydani/2026-11-25/), as GitHub Pages serves it.
  trailingSlash: 'always',
});
