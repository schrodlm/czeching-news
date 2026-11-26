import { describe, expect, it } from 'vitest';
import { rss } from './feed';

describe('rss', () => {
  const xml = rss({
    title: 'czeching_news',
    description: 'Denní přehled',
    link: 'https://schrodlm.github.io/czeching-news/',
    self: 'https://schrodlm.github.io/czeching-news/feed.xml',
    items: [
      {
        title: 'Přehled zpráv – středa 25. listopadu 2026',
        link: 'https://schrodlm.github.io/czeching-news/vydani/2026-11-25/',
        description: 'Rozpočet & <reaktory>',
        date: new Date('2026-11-25T05:00:00Z'),
        tags: ['vydání'],
      },
    ],
  });

  it('escapes the text and dates the item in RFC 822', () => {
    expect(xml).toContain('<description>Rozpočet &amp; &lt;reaktory&gt;</description>');
    expect(xml).toContain('<pubDate>Wed, 25 Nov 2026 05:00:00 GMT</pubDate>');
    expect(xml).toContain('<language>cs</language>');
  });
});
