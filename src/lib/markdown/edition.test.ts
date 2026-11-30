import { describe, expect, test } from 'vitest';
import { countWords, readingMinutes } from './edition';
import { render } from './render.testing';
import { vaultOf } from './vault';

const vault = vaultOf({
  'vydani/2026-11-24': '## Česko\n\n### Starší zpráva.\n',
  'vydani/2026-11-25': '',
  'temata/Česká energetika': '',
});

/** A story with every part, in the order the writing skill writes them. */
const story = (heading: string, extra = '') => `### ${heading}

**Ve zkratce:** Jedna věta o tom.

První odstavec.

Druhý odstavec.

**Proč na tom záleží:** Proto.

**Co bude dál:** Uvidíme.

> [!protiargumenty] Jak to vidí ti, kdo nesouhlasí
> - **Jana (ekonomka):** Ne. ([AP](https://apnews.com/))

![Foto](https://example.com/a.jpg) *Foto: Někdo*

<iframe src="https://www.youtube-nocookie.com/embed/x" title="Video"></iframe>

**Zdroje:** [ČTK](https://www.ceskenoviny.cz/) · [Reuters](https://www.reuters.com/)

**Souvisí:** [[Česká energetika]] · [[2026-11-24#Starší zpráva.|Dříve]] · [[2026-11-24]] · [[Klimatická politika]]
${extra}`;

const edition = `## Dnes v kostce

- [[#Druhá zpráva.|Shrnutí *druhé*]]
- [[#Nic takového|Chybí]]

## Svět

${story('První zpráva.')}

## Umělá inteligence

${story('Druhá zpráva.')}
`;

const rendered = () => render(edition, { vault });

describe('an edition', () => {
  test('is its sections, each headed by its name alone; the kostce is not in the HTML', async () => {
    const { html } = await rendered();
    expect(html).not.toContain('kostce');
    expect(html).toContain(
      '<section class="section" aria-labelledby="svět">\n' +
        '<div class="sec-head"><h2 id="svět">Svět</h2></div>\n' +
        '<article class="story" aria-labelledby="první-zpráva">',
    );
    expect(html).toContain('<div class="sec-head"><h2 id="umělá-inteligence">Umělá inteligence</h2></div>');
  });

  test('heads a section with no number, story count or wave', async () => {
    const { html } = await rendered();
    expect(html).not.toContain('§');
    expect(html).not.toContain('class="count"');
    expect(html).not.toContain('divider');
    expect(html).not.toContain('braille');
  });

  test('numbers its stories across the sections and puts every part in its place', async () => {
    const { html } = await rendered();
    const second = html.slice(html.indexOf('<article class="story" aria-labelledby="druhá-zpráva">'));
    expect(second).toBe(
      '<article class="story" aria-labelledby="druhá-zpráva">\n' +
        '<p class="story-meta"><span class="n">02</span></p>\n' +
        '<h3 id="druhá-zpráva">Druhá zpráva.</h3>\n' +
        '<p class="tldr"><span class="lbl">Ve zkratce</span>Jedna věta o tom.</p>\n' +
        '<figure><img src="https://example.com/a.jpg" alt="Foto" loading="lazy" decoding="async"><figcaption><span class="credit">Foto: Někdo</span></figcaption></figure>\n' +
        '<p>První odstavec.</p>\n' +
        '<figure><div class="video-box"><iframe src="https://www.youtube-nocookie.com/embed/x" title="Video" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div></figure>\n' +
        '<p>Druhý odstavec.</p>\n' +
        '<h4 class="lbl">Proč na tom záleží</h4>\n' +
        '<p>Proto.</p>\n' +
        '<h4 class="lbl">Co bude dál</h4>\n' +
        '<p>Uvidíme.</p>\n' +
        '<aside class="counter" aria-labelledby="druhá-zpráva-pa">\n' +
        '<h4 id="druhá-zpráva-pa">Protiargumenty</h4>\n' +
        '<p class="why">Jak to vidí ti, kdo nesouhlasí</p>\n' +
        '<ul>\n' +
        '<li><span class="who">Jana</span> <span class="role">(ekonomka)</span>: Ne. (<a href="https://apnews.com/" rel="noopener">AP</a>)</li>\n' +
        '</ul>\n' +
        '</aside>\n' +
        '<footer class="story-foot">\n' +
        '<div><span class="lbl">Zdroje</span><ul>\n' +
        '<li><a href="https://www.ceskenoviny.cz/" rel="noopener">ČTK</a></li>\n' +
        '<li><a href="https://www.reuters.com/" rel="noopener">Reuters</a></li>\n' +
        '</ul></div>\n' +
        '<div><span class="lbl">Souvisí</span><ul>\n' +
        '<li><a class="topic" href="/czeching-news/temata/ceska-energetika/">Česká energetika</a></li>\n' +
        '<li class="earlier"><a href="/czeching-news/vydani/2026-11-24/#starší-zpráva">↳ 24. 11.: Dříve</a></li>\n' +
        '<li class="earlier"><a href="/czeching-news/vydani/2026-11-24/">↳ 24. 11.: vydání č. 1</a></li>\n' +
        '<li>Klimatická politika</li>\n' +
        '</ul></div>\n' +
        '</footer>\n' +
        '</article>\n' +
        '</section>\n',
    );
  });

  test('hands the pages its data', async () => {
    const { edition: data } = await rendered();
    const first = { n: 1, id: 'první-zpráva', heading: 'První zpráva.', section: 'Svět', minutes: 1, topics: ['ceska-energetika'] };
    const second = { ...first, n: 2, id: 'druhá-zpráva', heading: 'Druhá zpráva.', section: 'Umělá inteligence' };
    expect(data).toEqual({
      kostce: [{ n: 2, id: 'druhá-zpráva', html: 'Shrnutí <em>druhé</em>' }],
      sections: [
        { name: 'Svět', no: 1, id: 'svět', stories: [first] },
        { name: 'Umělá inteligence', no: 3, id: 'umělá-inteligence', stories: [second] },
      ],
      stories: [first, second],
      minutes: 2,
      warnings: expect.any(Array),
    });
    expect(data!.stories[0]).toBe(data!.sections[0]!.stories[0]);
  });

  test('warns of a missing note, a kostce line without a story, and goes on', async () => {
    const { warnings, edition: data } = await rendered();
    expect(warnings).toEqual([
      'vydani/2026-11-25.md: [[#Nic takového]]: no heading "Nic takového" in that note; the link goes to the note',
      'vydani/2026-11-25.md: [[Klimatická politika]] links to a note that does not exist; it is shown as plain text',
      'vydani/2026-11-25.md: [[Klimatická politika]] links to a note that does not exist; it is shown as plain text',
      'vydani/2026-11-25.md: the "Dnes v kostce" line "Chybí" names no story of this edition; it is left out',
    ]);
    expect(data!.warnings).toEqual(warnings);
  });

  test('counts reading time from Ve zkratce through Protiargumenty, at 200 words a minute', async () => {
    const long = Array.from({ length: 401 }, () => 'slovo').join(' ');
    const { edition: data } = await render(`## Česko\n\n### Dlouhá.\n\n**Ve zkratce:** A.\n\n${long}\n\n**Zdroje:** ${Array.from({ length: 300 }, () => 'x').join(' ')}`, { vault });
    expect(data!.stories[0]!.minutes).toBe(3);
  });

  test('keeps the reading time in the data and off the story', async () => {
    const { html, edition: data } = await rendered();
    expect(data!.stories.map((story) => story.minutes)).toEqual([1, 1]);
    expect(html).not.toContain('min čtení');
    expect(html).not.toContain('class="tag"');
  });

  test('warns of what doesn\'t fit the contract and leaves it out', async () => {
    const { html, warnings } = await render('Úvod.\n\n## Sport\n\n### Gól.\n\nText.\n\n## Česko\n\nBez zprávy.\n\n### Zpráva.\n\nJen text.', { vault });
    expect(html).not.toContain('Úvod');
    expect(html).not.toContain('Gól');
    expect(html).not.toContain('Bez zprávy');
    expect(warnings.map((warning) => warning.replace('vydani/2026-11-25.md: ', ''))).toEqual([
      '"Úvod." stands before the first section; it is left out',
      '"## Sport" is not a section (Svět, Česko, Umělá inteligence, Informatika); it is left out with all it holds',
      '"Bez zprávy." stands in "Česko" before its first story; it is left out',
      'the story "Zpráva." has no "**Ve zkratce:**" line',
      'the story "Zpráva." has no "**Proč na tom záleží:**" paragraph',
      'the story "Zpráva." has no "**Zdroje:**" line',
    ]);
  });

  test('warns of a section out of order or repeated, and of a single source', async () => {
    const { warnings } = await render('## Česko\n\n### A.\n\n**Zdroje:** [X](https://x.cz/)\n\n## Svět\n\n### B.\n\n## Svět\n\n### C.', { vault });
    expect(warnings.filter((warning) => /section|source/.test(warning)).map((warning) => warning.replace('vydani/2026-11-25.md: ', ''))).toEqual([
      'the section "Svět" is out of order; the order is Svět, Česko, Umělá inteligence, Informatika',
      'the section "Svět" appears twice',
      'the story "A." has fewer than two sources',
    ]);
  });

  test('takes a colon written after the bold label', async () => {
    expect((await render('## Česko\n\n### A.\n\n**Ve zkratce**: Věta.', { vault })).html).toContain('<p class="tldr"><span class="lbl">Ve zkratce</span>Věta.</p>');
  });
});

describe('reading time', () => {
  test('counts words with a letter or a digit', () => {
    expect(countWords('Jedna – dvě, 3 a… —')).toBe(4);
  });

  test('rounds up, and is at least a minute', () => {
    expect([0, 1, 200, 201, 400].map(readingMinutes)).toEqual([1, 1, 1, 2, 2]);
  });
});
