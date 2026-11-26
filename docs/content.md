# The content contract

What the site accepts in `content/`, the Obsidian vault the writing skill fills. The build enforces
the front matter (src/content.config.ts) and fails on any mistake there; the body is parsed by the
markdown pipeline, which warns about what it cannot resolve and goes on. The invented sample
content in `tests/fixtures/content/` follows every rule here and uses every optional part.

`CONTENT_DIR` points the build at another folder with the same layout (`npm run build:fixtures`
uses the samples). Only the two folders below are read; anything else in the vault, such as
`README.md` or `.obsidian/`, is ignored. Subfolders of `vydani/` and `temata/` are ignored too.

## Editions: `content/vydani/YYYY-MM-DD.md`

One edition per day, named by its **publication date** (the morning it comes out). Its news are
from the day before: the edition `2026-11-25` covers Tuesday 24 November. The file name must be a
real date; anything else in `vydani/` fails the build.

The **edition number** is its 1-based position among all editions sorted by date: the oldest is
č. 1. It is not stored; adding an older edition renumbers the later ones.

### Front matter

```yaml
---
title: Přehled zpráv – středa 25. listopadu 2026
date: "2026-11-25"
lang: cs
description: "Ženevský summit bez prohlášení, rozpočet na rok 2027 a malé reaktory."
tags: [vydání, rozpočet]
---
```

| field | form |
| --- | --- |
| `title` | one line of text; the edition page's `<h1>` |
| `date` | `"YYYY-MM-DD"` **in quotes** (unquoted YAML is a timestamp and is refused), equal to the file name |
| `lang` | `cs`, nothing else |
| `description` | one line; the archive ledger and the RSS item show it. Quote it if it contains `: ` |
| `tags` | a list of text, `[]` for none |

All five are required, and no other field is allowed: an unknown field (Obsidian's `aliases`
included) fails the build with its name.

### Body

```markdown
## Dnes v kostce

- [[#Heading of a story|One-line summary]]

## Svět

### Heading of the story, a full sentence

**Ve zkratce:** one sentence.

One or two paragraphs.

**Proč na tom záleží:** …

**Co bude dál:** …

> [!protiargumenty] Jak to vidí ti, kdo nesouhlasí
> - **Kdo (role):** argument. ([Zdroj](https://…))

![alt](https://…) *Foto: credit*

**Zdroje:** [Outlet](https://…) · [Outlet](https://…)

**Souvisí:** [[Téma]] · [[2026-11-20#Heading|text]]
```

- **`## Dnes v kostce`** comes first: a dash list, each item one wikilink `[[#Heading|summary]]`
  to a story of this edition. Any number of items (the samples use 3–5).
- **Sections** are `##` headings, exactly `Svět`, `Česko`, `Umělá inteligence`, `Informatika`, in
  that order. A section may be missing; none may repeat, none other may appear. Each holds one
  or more stories.
- **A story** is a `###` heading, a full sentence, unique within the edition. Its parts, in this
  order, separated by blank lines:

  | part | required | form |
  | --- | --- | --- |
  | Ve zkratce | yes | a paragraph starting `**Ve zkratce:**`, one sentence |
  | body | yes | one or more plain paragraphs (wikilinks and links allowed) |
  | Proč na tom záleží | yes | a paragraph starting `**Proč na tom záleží:**` |
  | Co bude dál | no | a paragraph starting `**Co bude dál:**` |
  | Protiargumenty | no | the callout below |
  | media | no | an image line or a YouTube iframe, below |
  | Zdroje | yes | a paragraph starting `**Zdroje:**`, links separated by ` · `, at least two |
  | Souvisí | no | a paragraph starting `**Souvisí:**`, wikilinks separated by ` · ` |

  The labels are written exactly so, bold, colon inside the bold.
- **Protiargumenty** is an Obsidian callout of type `protiargumenty`. Its title is the subtitle
  the site shows; the writing skill always writes `Jak to vidí ti, kdo nesouhlasí`. Its body is a
  dash list, one item per voice:
  `- **Name (role):** argument. ([Source](https://…))`. The role in parentheses is optional
  (`**Sdružení Dolor:**`); the source link at the end is required.
- **An image**: `![alt](https://…) *Foto: credit*` on one line: the alt text describes the
  picture, the italic credit follows on the same line. The image is hotlinked, never copied.
- **A video**: `<iframe src="https://www.youtube-nocookie.com/embed/ID" title="…"></iframe>` on its
  own line. Only `youtube-nocookie.com/embed/` sources are allowed; the pipeline drops any other
  iframe with a warning. A credit line `*Video: credit*` may follow on the same line.
- **Headings must not contain** `#`, `|`, `^`, `:`, `[`, `]`: Obsidian cannot link to a heading
  through them. Use a dash (`–`) where a colon would go.

## Topics: `content/temata/<Název tématu>.md`

One note per running story, named by its Czech name with diacritics and spaces:
`Válka na Ukrajině.md`. Its address is the **topic slug** of that name: lowercase ASCII, diacritics
removed, every run of other characters turned into one hyphen, no hyphen at either end
(`/temata/valka-na-ukrajine/`; `topicSlug()` in src/lib/slug.ts). Two names with the same slug
fail the build.

### Front matter

```yaml
---
title: Válka na Ukrajině
lang: cs
description: "Jednání o příměří, výměny zajatců a summity."
tags: [svět, válka]
---
```

| field | form |
| --- | --- |
| `title` | the file name without `.md`, exactly; anything else fails the build |
| `lang` | `cs` |
| `description` | one line; the topic list shows it |
| `tags` | a list of text, `[]` for none |

All four are required; no other field is allowed.

### Body

A few paragraphs of context (wikilinks allowed), then:

```markdown
## Vývoj

- 2026-11-22 · [[2026-11-22#Heading|summary]]
- 2026-11-25 · [[2026-11-25#Heading|summary]]
```

One line per development, oldest first: the date of the edition, ` · `, a wikilink to the story.

## Wikilinks

Obsidian's syntax, `[[target]]` or `[[target|alias]]`; the alias is the link's text. Without an
alias the text is the target as written (`[[2026-11-24#Heading]]` reads `2026-11-24 › Heading`
in Obsidian; the site shows `Heading`). Targets:

| target | goes to |
| --- | --- |
| `[[YYYY-MM-DD]]` | `/czeching-news/vydani/YYYY-MM-DD/` |
| `[[YYYY-MM-DD#Heading]]` | `/czeching-news/vydani/YYYY-MM-DD/#<id of that heading>` |
| `[[#Heading]]` | `#<id of that heading>` on the same page |
| `[[Topic name]]` | `/czeching-news/temata/<topic slug>/` |
| `[[Topic name#Heading]]` | `/czeching-news/temata/<topic slug>/#<id>` |

- A target is a note when a file of that name exists in `vydani/` or `temata/` (an edition's name
  is its date). Obsidian matches names ignoring case; so does the site.
- **Heading ids** follow GitHub's rule, which keeps accents (`github-slugger`): lowercase, spaces
  to hyphens, punctuation dropped, a repeated heading on the same page numbered `-1`, `-2`
  (`headingIds()` in src/lib/slug.ts). `Česko` → `česko`; `Lorem ipsum – jednání o příměří.` →
  `lorem-ipsum--jednání-o-příměří`.
- The pipeline finds a `#Heading` target by the **heading's text** in the target note, ignoring
  case, and links to that heading's id. A heading it can't find links to the note alone, with a
  warning.
- A link to a note that does not exist renders as its **plain text** (the alias, or the target)
  with no link, and the build prints a warning naming the file and the target.
- Embeds (`![[…]]`) are not supported; the pipeline warns and drops them.
- The site's base path, `/czeching-news/`, comes from `import.meta.env.BASE_URL`, never written
  into the content.
