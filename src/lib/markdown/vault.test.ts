import { describe, expect, test } from 'vitest';
import { contentRoot } from '../content-root';
import { findHeading, noteHeadings, readVault, vaultOf } from './vault';

describe('noteHeadings', () => {
  test('gives every heading its GitHub id, accents kept, repeats numbered', () => {
    expect(noteHeadings('## Česko\n\n### Lorem ipsum – jednání o příměří.\n\n## Česko\n\n#### `code` and *emphasis*')).toEqual([
      { text: 'Česko', id: 'česko' },
      { text: 'Lorem ipsum – jednání o příměří.', id: 'lorem-ipsum--jednání-o-příměří' },
      { text: 'Česko', id: 'česko-1' },
      { text: 'code and emphasis', id: 'code-and-emphasis' },
    ]);
  });

  test('reads past the front matter', () => {
    expect(noteHeadings('---\ntitle: X\n---\n\n## Vývoj\n')).toEqual([{ text: 'Vývoj', id: 'vývoj' }]);
  });
});

describe('findHeading', () => {
  test('finds a heading by its text, ignoring case', () => {
    const headings = noteHeadings('## Česko\n\n### Vláda schválila rozpočet.');
    expect(findHeading(headings, 'vláda SCHVÁLILA rozpočet.')?.id).toBe('vláda-schválila-rozpočet');
    expect(findHeading(headings, 'Vláda schválila rozpočet')).toBeUndefined();
  });
});

describe('readVault', () => {
  const vault = readVault(contentRoot);

  test('numbers the editions by date, the oldest č. 1', () => {
    expect([...vault.editions.values()].map(({ date, number }) => [date, number])).toEqual([
      ['2026-11-22', 1],
      ['2026-11-23', 2],
      ['2026-11-24', 3],
      ['2026-11-25', 4],
    ]);
  });

  test('knows each topic by its name in lower case, with its slug', () => {
    expect(vault.topics.get('válka na ukrajině')).toMatchObject({ name: 'Válka na Ukrajině', slug: 'valka-na-ukrajine' });
    expect(vault.topics.size).toBe(3);
  });

  test('reads the headings of every note', () => {
    expect(vault.editions.get('2026-11-25')!.headings[0]).toEqual({ text: 'Dnes v kostce', id: 'dnes-v-kostce' });
  });

  test('is empty for a folder without notes', () => {
    const empty = readVault('/nonexistent');
    expect(empty.editions.size + empty.topics.size).toBe(0);
  });
});

describe('vaultOf', () => {
  test('builds the same from markdown in memory', () => {
    const vault = vaultOf({ 'vydani/2026-11-23': '## Svět', 'vydani/2026-11-22': '', 'temata/Česká energetika': '' });
    expect(vault.editions.get('2026-11-23')).toEqual({ date: '2026-11-23', number: 2, headings: [{ text: 'Svět', id: 'svět' }] });
    expect(vault.topics.get('česká energetika')?.slug).toBe('ceska-energetika');
  });
});
