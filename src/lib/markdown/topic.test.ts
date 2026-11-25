import { describe, expect, test } from 'vitest';
import { render } from './render.testing';
import { vaultOf } from './vault';

const vault = vaultOf({
  'vydani/2026-11-22': '## Svět\n\n### Jednání se obnovila.\n',
  'vydani/2026-11-23': '',
  'temata/Válka na Ukrajině': '',
});
const topic = (markdown: string) => render(markdown, { file: 'temata/Válka na Ukrajině.md', vault });

describe('a topic', () => {
  test('keeps its paragraphs and turns Vývoj into a ledger of editions', async () => {
    const { html, warnings } = await topic(
      'Kontext.\n\n## Vývoj\n\n' +
        '- 2026-11-22 · [[2026-11-22#Jednání se obnovila.|Jednání se po týdnu obnovila.]]\n' +
        '- 2026-11-23 · [[2026-11-23]]\n' +
        '- 2026-11-30 · [[2026-11-30#Budoucí|Ještě nevyšlo]]\n',
    );
    expect(html).toBe(
      '<p>Kontext.</p>\n' +
        '<h2 id="vývoj">Vývoj</h2>\n' +
        '<ol class="ledger">\n' +
        '<li><a href="/czeching_news/vydani/2026-11-22/#jednání-se-obnovila"><span class="dt">22. 11.</span><span class="dy">ne</span>' +
        '<span class="d">Jednání se po týdnu obnovila.</span><span class="no">č. 1</span></a></li>\n' +
        '<li><a href="/czeching_news/vydani/2026-11-23/"><span class="dt">23. 11.</span><span class="dy">po</span>' +
        '<span class="d">vydání č. 2</span><span class="no">č. 2</span></a></li>\n' +
        '<li>2026-11-30 · Ještě nevyšlo</li>\n' +
        '</ol>\n',
    );
    expect(warnings).toEqual(['temata/Válka na Ukrajině.md: [[2026-11-30#Budoucí]] links to a note that does not exist; it is shown as plain text']);
  });

  test('without Vývoj, says so', async () => {
    expect((await topic('Jen kontext.')).warnings).toEqual(['temata/Válka na Ukrajině.md: the topic has no "## Vývoj" list']);
  });

  test('hands the pages no edition data', async () => {
    expect((await topic('## Vývoj\n')).edition).toBeUndefined();
  });
});
