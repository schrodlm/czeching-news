import { describe, expect, test } from 'vitest';
import { parseVideo } from './media';
import { render } from './render.testing';
import { vaultOf } from './vault';

const vault = vaultOf({});
const inline = (markdown: string) => render(markdown, { file: 'jinde/poznámka.md', vault });

describe('parseVideo', () => {
  test('takes a youtube-nocookie iframe, its title and the credit after it', () => {
    expect(parseVideo('<iframe src="https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ" title="Tisková &amp; konference"></iframe> *Video: ČT24*')).toEqual({
      src: 'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ',
      title: 'Tisková & konference',
      credit: 'Video: ČT24',
    });
    expect(parseVideo('<iframe src="https://www.youtube-nocookie.com/embed/x?start=30"></iframe>')).toEqual({
      src: 'https://www.youtube-nocookie.com/embed/x?start=30',
      title: 'Video',
    });
  });

  test.each([
    '<iframe src="https://www.youtube.com/embed/x"></iframe>',
    '<iframe src="https://evil.example/embed/x"></iframe>',
    '<iframe src="https://www.youtube-nocookie.com/embed/x" onload="alert(1)"></iframe><script>alert(1)</script>',
    '<div>Text</div>',
  ])('refuses %s', (html) => {
    expect(parseVideo(html)).toBeUndefined();
  });
});

describe('figures', () => {
  test('an image with its credit becomes a figure, hotlinked and lazy', async () => {
    expect((await inline('![Náměstí za úsvitu](https://upload.wikimedia.org/a.jpg) *Foto: Jan Lorem / Wikimedia Commons*')).html).toBe(
      '<figure><img src="https://upload.wikimedia.org/a.jpg" alt="Náměstí za úsvitu" loading="lazy" decoding="async">' +
        '<figcaption><span class="credit">Foto: Jan Lorem / Wikimedia Commons</span></figcaption></figure>\n',
    );
  });

  test('an image without a credit has no caption', async () => {
    expect((await inline('![Alt](https://example.com/a.jpg)')).html).toBe(
      '<figure><img src="https://example.com/a.jpg" alt="Alt" loading="lazy" decoding="async"></figure>\n',
    );
  });

  test('an image inside running text stays where it is', async () => {
    expect((await inline('Text ![Alt](https://example.com/a.jpg) text.')).html).toBe('<p>Text <img src="https://example.com/a.jpg" alt="Alt"> text.</p>\n');
  });

  test('a video becomes a figure with its box and credit', async () => {
    expect((await inline('<iframe src="https://www.youtube-nocookie.com/embed/x" title="Záznam"></iframe> *Video: ČT24*')).html).toBe(
      '<figure><div class="video-box"><iframe src="https://www.youtube-nocookie.com/embed/x" title="Záznam" loading="lazy" ' +
        'allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>' +
        '<figcaption><span class="credit">Video: ČT24</span></figcaption></figure>\n',
    );
  });

  test('any other HTML is left out, with a warning; a comment goes quietly', async () => {
    const { html, warnings } = await inline('<iframe src="https://evil.example/x"></iframe>\n\nText <b>tučně</b>.\n\n<!-- poznámka -->');
    expect(html).toBe('<p>Text tučně.</p>\n');
    expect(warnings).toEqual([
      'jinde/poznámka.md: raw HTML is not allowed and is left out: <iframe src="https://evil.example/x"></iframe>',
      'jinde/poznámka.md: raw HTML is not allowed and is left out: <b>',
      'jinde/poznámka.md: raw HTML is not allowed and is left out: </b>',
    ]);
  });
});
