import { describe, expect, test } from 'vitest';
import { headingId, headingIds, topicSlug } from './slug';

describe('topicSlug', () => {
  test.each([
    ['Válka na Ukrajině', 'valka-na-ukrajine'],
    ['Česká energetika', 'ceska-energetika'],
    ['Regulace AI v EU', 'regulace-ai-v-eu'],
    ['  Ústí nad Labem – doprava ', 'usti-nad-labem-doprava'],
    ['Žluťoučký kůň: 2026', 'zlutoucky-kun-2026'],
  ])('%s → %s', (name, slug) => {
    expect(topicSlug(name)).toBe(slug);
  });
});

describe('headingId', () => {
  test('keeps accents and lowercases, as GitHub does', () => {
    expect(headingId('Česko')).toBe('česko');
    expect(headingId('Umělá inteligence')).toBe('umělá-inteligence');
  });

  test('drops punctuation but keeps hyphens', () => {
    expect(headingId('Vláda schválila rozpočet, opozice protestuje.')).toBe('vláda-schválila-rozpočet-opozice-protestuje');
    expect(headingId('Co–kdy: 2026-11-25')).toBe('cokdy-2026-11-25');
  });

  test('numbers repeats within one page', () => {
    const id = headingIds();
    expect([id('Vývoj'), id('Vývoj'), id('Vývoj')]).toEqual(['vývoj', 'vývoj-1', 'vývoj-2']);
    expect(headingIds()('Vývoj')).toBe('vývoj');
  });
});
