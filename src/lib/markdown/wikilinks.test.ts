import { describe, expect, test } from 'vitest';
import { render } from './render.testing';
import { vaultOf } from './vault';
import { parseWikilink, resolveWikilink } from './wikilinks';

const vault = vaultOf({
  'vydani/2026-11-22': '## Česko\n\n### Dolor sit amet – ČEZ odstaví dva bloky.\n',
  'vydani/2026-11-23': '## Svět\n',
  'temata/Česká energetika': 'Úvod.\n\n## Historie\n\n## Vývoj\n',
});

/** Renders a paragraph in a file that is neither an edition nor a topic, so only the links change. */
const inline = async (markdown: string) => render(markdown, { file: 'jinde/poznámka.md', vault });

describe('parseWikilink', () => {
  test.each([
    ['[[Česká energetika]]', { note: 'Česká energetika' }],
    ['[[Česká energetika|energetika]]', { note: 'Česká energetika', alias: 'energetika' }],
    ['[[2026-11-22#Dolor sit]]', { note: '2026-11-22', heading: 'Dolor sit' }],
    ['[[2026-11-22#Dolor sit|text]]', { note: '2026-11-22', heading: 'Dolor sit', alias: 'text' }],
    ['[[#Dolor sit|text]]', { note: '', heading: 'Dolor sit', alias: 'text' }],
    ['[[Note#Outer#Inner]]', { note: 'Note', heading: 'Inner' }],
    ['![[Obrázek.png]]', { note: 'Obrázek.png' }],
  ])('reads %s', (source, parts) => {
    expect(parseWikilink(source)).toEqual(parts);
  });
});

describe('resolveWikilink', () => {
  const here = { kind: 'edition' as const, name: '2026-11-25', headings: [{ text: 'Tady', id: 'tady' }] };
  const resolve = (source: string) => {
    const warnings: string[] = [];
    const resolution = resolveWikilink(parseWikilink(source), { vault, base: '/b/', here, warn: (w) => warnings.push(w) });
    return { resolution, warnings };
  };

  test('points a topic at its page, by its slug', () => {
    expect(resolve('[[česká ENERGETIKA]]').resolution).toEqual({ kind: 'topic', href: '/b/temata/ceska-energetika/', slug: 'ceska-energetika', label: 'Česká energetika' });
  });

  test('points an edition and a heading in it at the heading id', () => {
    expect(resolve('[[2026-11-22#dolor sit amet – čez odstaví dva bloky.]]').resolution).toEqual({
      kind: 'edition',
      href: '/b/vydani/2026-11-22/#dolor-sit-amet--čez-odstaví-dva-bloky',
      date: '2026-11-22',
      number: 1,
      label: 'Dolor sit amet – ČEZ odstaví dva bloky.',
      bare: false,
    });
    expect(resolve('[[2026-11-23]]').resolution).toMatchObject({ href: '/b/vydani/2026-11-23/', number: 2, label: '2026-11-23', bare: true });
  });

  test('keeps a heading on the same page to its fragment', () => {
    expect(resolve('[[#tady]]').resolution).toMatchObject({ kind: 'edition', href: '#tady', date: '2026-11-25', label: 'Tady' });
  });

  test('goes to the note alone when the heading is not there, and says so', () => {
    const { resolution, warnings } = resolve('[[2026-11-22#Nic takového]]');
    expect(resolution).toMatchObject({ href: '/b/vydani/2026-11-22/', label: '2026-11-22', bare: true });
    expect(warnings).toEqual(['[[2026-11-22#Nic takového]]: no heading "Nic takového" in that note; the link goes to the note']);
  });

  test('makes a missing note its plain text, and says so', () => {
    expect(resolve('[[Klimatická politika]]')).toEqual({
      resolution: { kind: 'missing', label: 'Klimatická politika' },
      warnings: ['[[Klimatická politika]] links to a note that does not exist; it is shown as plain text'],
    });
    expect(resolve('[[Klimatická politika|klima]]').resolution).toEqual({ kind: 'missing', label: 'klima' });
    expect(resolve('[[2027-01-01]]').resolution.kind).toBe('missing');
  });
});

describe('wikilinks in a page', () => {
  test('become links with the base path and the class wikilink', async () => {
    const { html, warnings } = await inline('Viz [[Česká energetika|energetiku]] a [[2026-11-22#Dolor sit amet – ČEZ odstaví dva bloky.]].');
    expect(html).toBe(
      '<p>Viz <a href="/czeching_news/temata/ceska-energetika/" class="wikilink">energetiku</a> a ' +
        '<a href="/czeching_news/vydani/2026-11-22/#dolor-sit-amet--čez-odstaví-dva-bloky" class="wikilink">Dolor sit amet – ČEZ odstaví dva bloky.</a>.</p>\n',
    );
    expect(warnings).toEqual([]);
  });

  test('keep the markup of an alias', async () => {
    expect((await inline('[[Česká energetika|*česká* energetika]]')).html).toContain('class="wikilink"><em>česká</em> energetika</a>');
  });

  test('show the name of the note, not the name as written', async () => {
    expect((await inline('[[česká energetika]]')).html).toContain('>Česká energetika</a>');
  });

  test('leave a missing note as plain text, with a warning naming the file', async () => {
    const { html, warnings } = await inline('Viz [[Klimatická politika]].');
    expect(html).toBe('<p>Viz Klimatická politika.</p>\n');
    expect(warnings).toEqual(['jinde/poznámka.md: [[Klimatická politika]] links to a note that does not exist; it is shown as plain text']);
  });

  test('find a heading on their own page', async () => {
    const { html, warnings } = await render('Viz [[#Historie|dějiny]].\n\n## Historie\n\n## Vývoj\n', { file: 'temata/Česká energetika.md', vault });
    expect(html).toContain('<a href="#historie" class="wikilink">dějiny</a>');
    expect(warnings).toEqual([]);
  });

  test('leave markdown links alone', async () => {
    expect((await inline('[Odkaz](#kotva) a [web](https://example.com/)')).html).toBe(
      '<p><a href="#kotva">Odkaz</a> a <a href="https://example.com/" rel="noopener">web</a></p>\n',
    );
  });

  test('drop an embed, with a warning', async () => {
    const { html, warnings } = await inline('Před ![[Obrázek.png]] po.');
    expect(html).toBe('<p>Před  po.</p>\n');
    expect(warnings).toEqual(['jinde/poznámka.md: embeds are not supported; ![[Obrázek.png]] is left out']);
  });
});
