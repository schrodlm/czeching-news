# czeching_news

A daily Czech news digest written by AI, published as a static site at
<https://schrodlm.github.io/czeching_news/>. Every morning at 6:00 one edition comes out with
yesterday's news from four sections (Svět, Česko, Umělá inteligence, Informatika). Each story
rests on at least two independent sources, goes through one skeptic pass, and may carry a
*Protiargumenty* panel with the strongest objections from people who see it differently. How the
digest is made is explained on the site itself, at [/o-projektu/](https://schrodlm.github.io/czeching_news/o-projektu/).

The site is Astro, in the same palette and fonts as [schrodlm.github.io](https://schrodlm.github.io)
(the "Dálnopis" design: IBM Plex Mono, Literata and braille drawings set in Garden Braille, all
served by the site). The whole site is in Czech.

## Writing content: `content/` is an Obsidian vault

Open `content/` in Obsidian as a vault. The site reads two folders from it and nothing else:

- `content/vydani/YYYY-MM-DD.md`: one edition, named by its publication date. Its news are from
  the day before.
- `content/temata/<Název tématu>.md`: one topic note per running story, named in Czech with
  diacritics (`Válka na Ukrajině.md`, served at `/temata/valka-na-ukrajine/`).

An edition looks like this:

```markdown
---
title: Přehled zpráv – středa 25. listopadu 2026
date: "2026-11-25"
lang: cs
description: "Ženevský summit bez prohlášení, rozpočet na rok 2027 a malé reaktory."
tags: [vydání]
---

## Dnes v kostce

- [[#Summit v Ženevě skončil bez prohlášení|Summit v Ženevě skončil bez prohlášení.]]

## Svět

### Summit v Ženevě skončil bez prohlášení

**Ve zkratce:** one sentence.

One or two paragraphs.

**Proč na tom záleží:** …

> [!protiargumenty] Jak to vidí ti, kdo nesouhlasí
> - **Jana Nováková (ekonomka):** argument. ([Zdroj](https://…))

**Zdroje:** [ČTK](https://…) · [Reuters](https://…)

**Souvisí:** [[Válka na Ukrajině]] · [[2026-11-23#Kyjev a Moskva si vyměnily zajatce|výměna zajatců]]
```

Links are Obsidian wikilinks, so they work in the vault and on the site alike:
`[[2026-11-24]]`, `[[2026-11-24#Heading]]`, `[[#Heading]]` and `[[Topic name]]`, each with an
optional `|alias`. A link to a note that doesn't exist is shown as plain text and the build prints
a warning. The front matter is checked strictly: a missing, misspelt or extra field fails the
build and names the file.

The full rules (the order of a story's parts, images and videos, topic notes and their *Vývoj*
list, heading anchors) are in [docs/content.md](docs/content.md). The HTML an edition turns into,
and how the markdown pipeline in `src/lib/markdown/` builds it, is in [docs/html.md](docs/html.md).
The invented sample content in `tests/fixtures/content/` uses every rule and is what the tests and
`npm run build:fixtures` run on.

## Commands

Needs Node.js 24 (`.nvmrc`); Astro refuses anything older than 22.

```bash
npm ci
npm run dev             # http://localhost:4321/czeching_news/
npm run check           # type-check (astro check)
npm test                # unit tests (vitest), on the sample content
npm run build           # build dist/ from content/, as the deploy does
npm run build:fixtures  # build dist/ from the sample content in tests/fixtures/content/
npm run preview         # serve dist/ at http://localhost:4321/czeching_news/
```

`CONTENT_DIR=<folder>` points any of them at another vault with the same layout. The dev server
re-renders only the note you edit; restart it after adding or renaming a note, so links to it
resolve.

## Deploy

Every push to `main` runs [.github/workflows/deploy.yml](.github/workflows/deploy.yml): it
type-checks, runs the tests, builds from `content/` and publishes `dist/` to GitHub Pages. The
site lives below the base path `/czeching_news/`, set in `astro.config.mjs`. In the repository's
settings, Pages must have **GitHub Actions** as its source.

Errors in the news are reported as [GitHub issues](https://github.com/schrodlm/czeching_news/issues).
