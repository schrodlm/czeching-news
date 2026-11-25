# czeching_news

A daily Czech news digest written by AI, published as a static site at
<https://schrodlm.github.io/czeching_news/>. Astro; the content is the Obsidian vault in `content/`.

```bash
npm ci
npm run dev             # http://localhost:4321/czeching_news/
npm run check           # type-check
npm test                # unit tests (vitest), on the sample content
npm run build:fixtures  # build from the invented sample content in tests/fixtures/content/
npm run build           # build from content/, as the deploy does
```

Needs the Node.js version in `.nvmrc` (24). `CONTENT_DIR` points the build at another content
folder. The content contract is [docs/content.md](docs/content.md).
