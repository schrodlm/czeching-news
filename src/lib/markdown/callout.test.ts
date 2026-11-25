import { describe, expect, test } from 'vitest';
import { render } from './render.testing';
import { vaultOf } from './vault';

const vault = vaultOf({});
const inline = async (markdown: string) => (await render(markdown, { file: 'jinde/poznámka.md', vault })).html;

describe('the Protiargumenty callout', () => {
  test('becomes the panel, each voice split into who and role', async () => {
    expect(
      await inline(
        '> [!protiargumenty] Jak to vidí ti, kdo nesouhlasí\n' +
          '> - **Jana Lorenzová (ekonomka, Lorem institut):** Argument. ([Lorem Deník](https://example.com/))\n' +
          '> - **Sdružení Dolor:** Jiný *argument*. ([AP](https://apnews.com/))',
      ),
    ).toBe(
      '<aside class="counter">\n' +
        '<p class="why">Jak to vidí ti, kdo nesouhlasí</p>\n' +
        '<ul>\n' +
        '<li><span class="who">Jana Lorenzová</span> <span class="role">(ekonomka, Lorem institut)</span>: Argument. (<a href="https://example.com/" rel="noopener">Lorem Deník</a>)</li>\n' +
        '<li><span class="who">Sdružení Dolor</span>: Jiný <em>argument</em>. (<a href="https://apnews.com/" rel="noopener">AP</a>)</li>\n' +
        '</ul>\n' +
        '</aside>\n',
    );
  });

  test('takes the role from the last parenthesis of the name', async () => {
    expect(await inline('> [!protiargumenty] T\n> - **Petr (Ipsum) Novák (poslanec):** A.')).toContain(
      '<span class="who">Petr (Ipsum) Novák</span> <span class="role">(poslanec)</span>: A.',
    );
  });

  test('keeps the title as written, and gives one to a callout without', async () => {
    expect(await inline('> [!protiargumenty] Jinak řečeno\n> - **A:** b.')).toContain('<p class="why">Jinak řečeno</p>');
    expect(await inline('> [!PROTIARGUMENTY]\n> - **A:** b.')).toContain('<p class="why">Jak to vidí ti, kdo nesouhlasí</p>');
  });

  test('leaves a voice without a bold name as it is', async () => {
    expect(await inline('> [!protiargumenty] T\n> - Bez jména.')).toContain('<li>Bez jména.</li>');
  });

  test('leaves other callouts and quotations alone', async () => {
    expect(await inline('> [!note] Poznámka\n> Text.')).toBe('<blockquote>\n<p>[!note] Poznámka\nText.</p>\n</blockquote>\n');
    expect(await inline('> Citát.')).toBe('<blockquote>\n<p>Citát.</p>\n</blockquote>\n');
  });
});
