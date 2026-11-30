// The whole pipeline over the invented sample content (tests/fixtures/content/), which uses every
// part of the content contract: the pages built from it must hold together.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, test } from 'vitest';
import { contentRoot } from '../content-root';
import { BASE, type Rendered, render } from './render.testing';
import { readVault } from './vault';

const vault = readVault(contentRoot);
const notes = ['vydani', 'temata'].flatMap((folder) => readdirSync(join(contentRoot, folder)).filter((file) => file.endsWith('.md')).map((file) => `${folder}/${file}`));
const pages = new Map<string, Rendered>();

beforeAll(async () => {
  for (const file of notes) pages.set(file, await render(readFileSync(join(contentRoot, file), 'utf8'), { file, vault }));
});

const page = (file: string) => pages.get(file)!;
const ids = (html: string) => new Set([...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]));
/** The page a site address shows, by its note's file. */
function fileOf(path: string): string | undefined {
  const edition = /^vydani\/(\d{4}-\d{2}-\d{2})\/$/.exec(path);
  if (edition) return `vydani/${edition[1]}.md`;
  const topic = [...vault.topics.values()].find((candidate) => path === `temata/${candidate.slug}/`);
  return topic && `temata/${topic.name}.md`;
}

describe('the sample content', () => {
  test('renders with no warning but the one link to a missing note', () => {
    expect([...pages.values()].flatMap((rendered) => rendered.warnings)).toEqual([
      'vydani/2026-11-24.md: [[Klimatická politika]] links to a note that does not exist; it is shown as plain text',
    ]);
  });

  test('links only to pages and headings that exist', () => {
    let checked = 0;
    for (const [file, { html }] of pages) {
      for (const [, href] of html.matchAll(/ href="([^"]+)"/g)) {
        if (/^https?:/.test(href!)) continue;
        const [path, fragment] = href!.split('#') as [string, string | undefined];
        const target = path === '' ? file : fileOf(path.slice(BASE.length));
        expect(target, `${file}: ${href}`).toBeDefined();
        expect(path === '' || path.startsWith(BASE), href).toBe(true);
        if (fragment) expect(ids(page(target!).html).has(fragment), `${file}: ${href}`).toBe(true);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(20);
  });

  test('gives no two elements of a page the same id', () => {
    for (const { html } of pages.values()) {
      const all = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
      expect(all.length).toBe(new Set(all).size);
    }
  });

  test('numbers the eleven stories of 2026-11-25 across its four sections', () => {
    const { edition, html } = page('vydani/2026-11-25.md');
    expect(edition!.sections.map((section) => [section.no, section.stories.length])).toEqual([[1, 4], [2, 4], [3, 2], [4, 1]]);
    expect(edition!.stories.map((story) => story.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect([...html.matchAll(/<span class="n">(\d+)<\/span>/g)].map((match) => match[1])).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11']);
    expect(edition!.kostce.map((item) => item.n)).toEqual([1, 5, 6, 10]);
    expect(edition!.minutes).toBe(edition!.stories.reduce((sum, story) => sum + story.minutes, 0));
  });

  test('keeps a section\'s number when the edition lacks one (2026-11-23 has no Informatika)', () => {
    expect(page('vydani/2026-11-23.md').edition!.sections.map((section) => section.no)).toEqual([1, 2, 3]);
  });

  test('has its images and videos where the draft shows them', () => {
    for (const file of ['vydani/2026-11-23.md', 'vydani/2026-11-25.md']) expect(page(file).html).toMatch(/<\/p>\n<figure><img /);
    for (const file of ['vydani/2026-11-24.md', 'vydani/2026-11-25.md']) expect(page(file).html).toContain('<figure><div class="video-box">');
    expect(page('vydani/2026-11-25.md').html).toMatch(/<p class="tldr">.*<\/p>\n<figure><img /);
  });

  test('draws a voice without a role (Sdružení Dolor)', () => {
    expect(page('vydani/2026-11-25.md').html).toContain('<span class="who">Sdružení Dolor</span>: ');
  });

  test('knows which stories link to a topic', () => {
    const linking = [...pages.values()].flatMap(({ edition }) => edition?.stories.filter((story) => story.topics.includes('valka-na-ukrajine')) ?? []);
    expect(linking.length).toBeGreaterThan(0);
  });

  test('turns each topic\'s Vývoj into a ledger', () => {
    const { html } = page('temata/Válka na Ukrajině.md');
    expect([...html.matchAll(/<span class="dt">([^<]+)<\/span>/g)].map((match) => match[1])).toEqual(['22. 11.', '23. 11.', '25. 11.']);
    expect(html).not.toContain('class="no"');
  });
});
