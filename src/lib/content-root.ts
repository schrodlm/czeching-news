// Where the Obsidian vault is read from. Its own module, free of `astro:content`, because both the
// collections (src/content.config.ts) and the markdown pipeline (astro.config.mjs) need it, and the
// config can't import a module that imports `astro:content`.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The vault lives in content/. Tests and `npm run build:fixtures` point CONTENT_DIR at the invented
// sample content in tests/fixtures/content/ instead. A relative path is taken from the project's
// root, wherever the build is run from.
export const contentRoot = resolve(fileURLToPath(new URL('../..', import.meta.url)), process.env.CONTENT_DIR ?? 'content');
