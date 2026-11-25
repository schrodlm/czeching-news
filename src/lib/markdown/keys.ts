// Where an edition's data waits for the pages: the key in the render's front matter, which Astro
// returns from `render(entry)` as `remarkPluginFrontmatter`. Its own module, so data.ts can import
// it without pulling the pipeline into the pages.
export const EDITION_DATA = 'edition';
