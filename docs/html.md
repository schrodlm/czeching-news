# The HTML an edition renders to

The contract between the **markdown pipeline** (markdown in, HTML and data out) and the **pages**
(which wrap that HTML in the page and build lists from the data), so the two can be built in
parallel. The markup and class names are draft B's (`vydani.html`), and `src/styles/site.css`,
ported from the draft, styles exactly this markup. The content it starts from is in
[content.md](content.md); the data that goes with the HTML is typed in `src/lib/edition-model.ts`.

Throughout: text is HTML-escaped; `BASE` is `import.meta.env.BASE_URL` (`/czeching-news/`);
ids come from one `headingIds()` (src/lib/slug.ts) per page, fed every heading in document order,
`## Dnes v kostce` included, so the ids match what a wikilink computes. Inline markdown (emphasis,
links, wikilinks) renders as usual inside every part below.

## Who renders what

| part | rendered by | from |
| --- | --- | --- |
| masthead, footer | pages | — |
| `<h1>`, meta line, ed-nav | pages | front matter, `RenderedEdition` |
| Dnes v kostce (edition and front page) | pages | `RenderedEdition.kostce` |
| the news sections and their stories | **pipeline** | the body, `RenderedEdition.html` |
| a topic's body | **pipeline** | the topic note, `RenderedTopic.html` |

The pipeline drops `## Dnes v kostce` from the HTML and returns its items as data, because the
front page shows the same block with links into the edition page.

## The data

- **Story number** `n`: 1-based in document order across the edition, shown as two digits.
- **Section number** `no`: the section's place in `Svět, Česko, Umělá inteligence, Informatika`
  (1–4), kept when an earlier section is missing (no Česko: Umělá inteligence is still §3).
  It stays in the data; no page shows it.
- **Reading time** `minutes`: the words of the story from Ve zkratce through Protiargumenty
  (heading, media, Zdroje and Souvisí excluded), at 200 words a minute, rounded up, at least 1.
  The edition's time is the sum. It stays in the data; no page shows it.
- **Topics** of a story: the slugs of existing topics it links to anywhere, each once. The topic
  list counts a topic's stories from these; a topic page lists the stories that link to it,
  newest edition first.
- **Kostce items**: each `[[#Heading|summary]]` becomes `{ n, id, html }` of the story it names.
  An item naming no story of the edition is dropped, with a warning.

## The news sections

One per section present, in order:

```html
<section class="section" aria-labelledby="svět">
  <div class="sec-head">
    <h2 id="svět">Svět</h2>
  </div>
  <article class="story">…</article>
  <article class="story">…</article>
</section>
```

The head is the section's name and a rule the CSS draws after it to the column's edge: no
number, no story count, no drawing under it.

## A story

```html
<article class="story" aria-labelledby="ID">
  <p class="story-meta"><span class="n">01</span></p>
  <h3 id="ID">Heading of the story, a full sentence</h3>
  <p class="tldr"><span class="lbl">Ve zkratce</span>One sentence.</p>
  [image figure]
  <p>First paragraph.</p>
  [video figure]
  <p>Second paragraph.</p>
  <h4 class="lbl">Proč na tom záleží</h4>
  <p>…</p>
  <h4 class="lbl">Co bude dál</h4>                    (optional)
  <p>…</p>
  [Protiargumenty panel]                             (optional)
  <footer class="story-foot">
    <div><span class="lbl">Zdroje</span><ul>…</ul></div>
    <div><span class="lbl">Souvisí</span><ul>…</ul></div>   (optional)
  </footer>
</article>
```

- `ID` is the heading's id (above); the article carries no id of its own. The CSS gives the
  `<h3>` a scroll margin so a jump to it keeps the story's number in view.
- `.story-meta`: the two-digit number alone, which the kostce's `→ 01` points at. The section
  stands in its head above, and the reading time is not shown.
- `.tldr .lbl` stays in the HTML but the CSS hides it from sight, so a screen reader still says
  `Ve zkratce`; the green rule beside the sentence marks it for the eye.
- The labels lose their colon and bold: `**Proč na tom záleží:** text` becomes the `<h4>` and a
  `<p>` with the text. `<h4 class="lbl">` is not fed to `headingIds()`.
- **Media moves** to where the draft shows it, whatever its place in the markdown: an image
  right after the `.tldr`, a video right after the first body paragraph.

### Image

```html
<figure>
  <img src="https://…" alt="the alt text" loading="lazy" decoding="async">
  <figcaption><span class="credit">Foto: credit</span></figcaption>
</figure>
```

The credit is the italic text after the image, without its asterisks. With no credit, no
`<figcaption>`. The alt text is not repeated in the caption.

### Video

```html
<figure>
  <div class="video-box">
    <iframe src="https://www.youtube-nocookie.com/embed/ID" title="the title" loading="lazy"
      allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
  </div>
  <figcaption><span class="credit">Video: credit</span></figcaption>   (when given)
</figure>
```

The `title` is the iframe's own, or `Video` when it has none. Any other iframe or raw HTML in
the body is dropped with a warning.

### Protiargumenty

```html
<aside class="counter" aria-labelledby="ID-pa">
  <h4 id="ID-pa">Protiargumenty</h4>
  <p class="why">Jak to vidí ti, kdo nesouhlasí</p>
  <ul>
    <li><span class="who">Jana Lorenzová</span> <span class="role">(ekonomka, Lorem institut)</span>: argument. (<a href="https://…">Lorem Deník</a>)</li>
    <li><span class="who">Sdružení Dolor</span>: argument. (<a href="https://…">AP</a>)</li>
  </ul>
</aside>
```

- `ID-pa` is the story's id plus `-pa`; it is not fed to `headingIds()`.
- `.why` is the callout's title as written.
- From `**Name (role):** rest`: the name is the bold text before its last ` (`, the role the
  parenthesised part with its parentheses; without parentheses there is no `.role` span. The rest
  follows `: ` as inline markdown, so the source link keeps its parentheses.

### Sources and related

```html
<footer class="story-foot">
  <div><span class="lbl">Zdroje</span><ul>
    <li><a href="https://…">ČTK</a></li>
    <li><a href="https://…">Reuters</a></li>
  </ul></div>
  <div><span class="lbl">Souvisí</span><ul>
    <li><a class="topic" href="BASE/temata/valka-na-ukrajine/">Válka na Ukrajině</a></li>
    <li class="earlier"><a href="BASE/vydani/2026-11-22/#ID">↳ 22. 11.: Odstávka v Dukovanech</a></li>
    <li class="earlier"><a href="BASE/vydani/2026-11-23/">↳ 23. 11.: vydání č. 2</a></li>
    <li>Klimatická politika</li>
  </ul></div>
</footer>
```

- Zdroje: one `<li>` per link, in order; the ` · ` separators are dropped.
- Souvisí, one `<li>` per wikilink:
  - a topic: `<a class="topic">` with the alias or the topic's name (the CSS draws the `#`);
  - an edition or a story in one: `<li class="earlier">`, the text `↳ D. M.: ` and the alias, or
    the heading, or, for a bare `[[YYYY-MM-DD]]`, `vydání č. N`;
  - a note that doesn't exist: a bare `<li>` with the plain text, and a warning.

## Wikilinks in running text

```html
<a class="wikilink" href="BASE/temata/ceska-energetika/">česká energetika</a>
<a class="wikilink" href="BASE/vydani/2026-11-22/#ID">heading text</a>
<a class="wikilink" href="#ID">zprávu o licencích</a>
Klimatická politika                                     (missing note: plain text)
```

The text is the alias, else the heading for a `#Heading` target, else the note's name.

## A topic's body

The paragraphs as `<p>`, then the Vývoj list as a ledger:

```html
<h2 id="vývoj">Vývoj</h2>
<ol class="ledger">
  <li><a href="BASE/vydani/2026-11-22/#ID"><span class="dt">22. 11.</span><span class="dy">ne</span><span class="d">Jednání o příměří se po týdnu obnovila.</span></a></li>
</ol>
```

`.dt` the edition's date as `D. M.`, `.dy` its weekday (`po út st čt pá so ne`), `.d` the alias.
A row reads `22. 11.  ne  Jednání o příměří…`, with no column titles and no edition number. A
line whose target is missing is a `<li>` with the plain text.

The pages draw the same `ol.ledger` with `Ledger.astro`: the front page's archive, under a
`.sec-head` reading `Archiv` and one `h3.ledger-month` per month, one row per edition with its
description; a topic page, under `Zprávy k tématu`, one row per story that links to the topic.

## Page chrome, for the pages

Not the pipeline's, listed so the edition page matches the draft: `.mast.frame` opening with
`p.away` (a link back to my personal site, `← zpět na schrodlm.github.io`), then `.mast-line`
(`.brand` `czeching<b>_</b>news`, `.sep.first` `──`, and a muted link `zprávy píše umělá
inteligence` to `BASE/o-projektu/`; on a phone the link wraps under the brand and the `.sep`
hides), `nav ul.nav` with `[Dnes] [Archiv] [Témata] [O projektu]` (the current one
`aria-current="page"`, written `[>Dnes]`); the masthead ends in a thin rule, its bottom border.
That link is the page's AI disclosure; there is no band under the masthead and no braille strip
above or below it. Then `main#obsah.frame`, the page's single column, with nothing beside it:
masthead, column and footer share one `.frame` at the reading measure. `.page-head` with `<h1>`
and `.meta`, one short thing: the news day on the front page (`úterý 24. listopadu 2026`), `zprávy
z úterý 24. 11.` on an edition, a line on what topics are on the topic list, and a link to all
topics on a topic page; `section.kostce` > `ol` > `li` > `a.ref` (`→ 01`) + `<span>` summary; `nav.ed-nav`
with `a.prev`, `a.next` or `span.off`; `footer.foot.frame` with `ART.map` in `.foot-map`, and
`.foot-text`, whose sentence about the AI and the two sources is the second disclosure and whose
last line is the same `p.away`. `vydani.html` and `index.html` of draft B show each in place, apart from the
band and strips they still draw, the edition's table of contents, the front page's side panel
and its list of every story: each headline shows once, in its edition, and the front page leads
from Dnes v kostce to `a.cta` `Číst celé vydání →`.

## Data for pages

The pages render an edition's or a topic's HTML with Astro's `render()` (`<Content />`) and take
everything else from one module of the pipeline, so they never parse HTML or markdown:

```ts
// src/lib/markdown/data.ts
import type { CollectionEntry } from 'astro:content';
import type { RenderedEdition, RenderedTopic } from '../edition-model';

/** An edition's data: RenderedEdition without `html` (render(entry) gives the HTML). */
export type EditionData = Omit<RenderedEdition, 'html'>;

/**
 * The data of one edition. Cheap to call again for the same entry: the front page, the topic
 * pages and the feed call it for every edition, so the result is cached per entry id.
 */
export function editionData(entry: CollectionEntry<'vydani'>): Promise<EditionData>;
```

- How the module gets the data: the pipeline's structure plugin stores `EditionData` in the
  render's `astro.frontmatter.edition`; `editionData()` calls `render(entry)` and returns
  `remarkPluginFrontmatter.edition`, with `stories` made the same objects as in `sections` again
  (the data passes through Astro's content store as JSON).
- The pages need no data for a topic beyond its front matter and `<Content />`: a topic's story
  count and its backlinks are the stories whose `StoryInfo.topics` hold its slug.
- Warnings are printed by the pipeline; the pages don't print them again.
- The pages work out themselves: the edition number (position by date), the news day (the day
  before the date), dates in Czech, prev/next editions, and the topic counts.

## How the pipeline is built

`src/lib/markdown/`, handed to Astro in astro.config.mjs as
`satteri(newsMarkdown({ base, contentDir }))`. Sätteri is Astro 7's markdown processor, as on the
personal site; its mdast plugins are what remark plugins are to unified, its hast plugins what
rehype plugins are. In the order they run:

| module | stage | does |
| --- | --- | --- |
| `features.ts` | parser | GFM and Obsidian wikilinks on; smart punctuation off, so a heading reads the same to the page and to a wikilink |
| `media.ts` (`rawHtmlPlugin`) | mdast | keeps a youtube-nocookie iframe, drops all other raw HTML with a warning (an HTML comment quietly) |
| `callout.ts` | mdast | `> [!protiargumenty]` → `aside.counter`, `.why`, `.who` and `.role` |
| `wikilinks.ts` | mdast | resolves `[[…]]` against the vault (`vault.ts`), drops `![[…]]` embeds |
| `media.ts` (`figurePlugin`) | hast | image paragraphs and kept iframes → `<figure>` |
| `index.ts` (`notePlugin`) | hast | heading ids, then `edition.ts` or `topic.ts`; prints the warnings |
| `index.ts` (`externalLinkPlugin`) | hast | `rel="noopener"` on links to other sites |

- **Which note is rendered** comes from the file's path: a dated file in `vydani/` is an edition,
  a file in `temata/` a topic; any other markdown only gets the links, media and callouts.
- **The vault** is read from the content folder on every render (each note's headings cached by
  its modification time), since the collections can't be asked while they are being loaded.
- **Fresh renders:** Astro keeps rendered entries between builds, but a note's HTML depends on
  the other notes, so `src/content.config.ts` empties the content store at the start of every
  build. The dev server re-renders only the file that changed: restart it after adding a note.
- **Wikilink data:** a resolved wikilink carries `data-wiki`, `data-topic`, `data-date`,
  `data-number` and `data-bare` to the structure step, which reads and removes them; the page
  never sees them. Internal addresses are written undecoded (`#česko`).
- **Label ids:** Astro gives every heading without an id one of its own after the pipeline has run,
  so each `<h4 class="lbl">` ends up with `id="proč-na-tom-záleží"`, `-1`, … Nothing links to them.
- **Warnings** go to the build log as `[czeching_news] vydani/2026-11-24.md: …` and into
  `EditionData.warnings`; nothing in the content fails the build except its front matter.
- **Tests:** a test file per module, on small markdown strings rendered through the whole
  pipeline (`render.testing.ts`), and `fixtures.test.ts` over the sample content: no warning but
  the expected one, every internal link lands on a page and an id that exist, no id repeats.
