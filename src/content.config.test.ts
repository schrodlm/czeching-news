import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { z } from 'astro/zod';
import { describe, expect, test } from 'vitest';
import { collections } from './content.config';

const schema = (name: keyof typeof collections) => collections[name].schema as z.ZodType;

const edition = {
  title: 'Přehled zpráv – středa 25. listopadu 2026',
  date: '2026-11-25',
  lang: 'cs',
  description: 'Jedna řádka o vydání.',
  tags: ['vydání'],
};
const topic = { title: 'Válka na Ukrajině', lang: 'cs', description: 'Jedna řádka o tématu.', tags: [] };

/** The messages a value fails with, as "field: message". */
function problems(name: keyof typeof collections, value: unknown): string[] {
  const result = schema(name).safeParse(value);
  return result.success ? [] : result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
}

describe('the schemas', () => {
  test('take a well-formed edition and topic', () => {
    expect(problems('vydani', edition)).toEqual([]);
    expect(problems('temata', topic)).toEqual([]);
  });

  test('refuse a field they do not take, by name', () => {
    expect(problems('vydani', { ...edition, author: 'AI' })).toEqual([
      'author: is not a field an edition takes (see docs/content.md)',
    ]);
    expect(problems('temata', { ...topic, date: '2026-11-25' })).toEqual([
      'date: is not a field a topic takes (see docs/content.md)',
    ]);
  });

  test('require every field', () => {
    expect(problems('vydani', { title: 'X' })).toEqual([
      'date: is required: a date written "YYYY-MM-DD", in quotes',
      'lang: is required: cs',
      'description: is required: text',
      'tags: is required: a list of tags, [] for none',
    ]);
  });

  test('want the date quoted, and real', () => {
    expect(problems('vydani', { ...edition, date: new Date('2026-11-25T00:00:00Z') })).toEqual([
      'date: must be in quotes: date: "YYYY-MM-DD" (unquoted, YAML reads it as a timestamp)',
    ]);
    expect(problems('vydani', { ...edition, date: '2026-02-30' })).toEqual([
      'date: must be a date written "YYYY-MM-DD", in quotes',
    ]);
  });

  test('want Czech and a one-line description', () => {
    expect(problems('temata', { ...topic, lang: 'en', description: 'a\nb' })).toEqual([
      'lang: must be cs',
      'description: must fit on one line',
    ]);
  });
});

/** Builds the sample content with one file changed, and returns what the build printed. */
function buildWith(file: string, text: string | null): { status: number | null; output: string } {
  const dir = mkdtempSync(join(tmpdir(), 'czeching-content-'));
  try {
    cpSync('tests/fixtures/content', dir, { recursive: true });
    if (text === null) rmSync(join(dir, file));
    else writeFileSync(join(dir, file), text);
    const run = spawnSync('npx', ['astro', 'sync'], {
      env: { ...process.env, CONTENT_DIR: dir },
      encoding: 'utf8',
    });
    return { status: run.status, output: `${run.stdout}${run.stderr}` };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const front = (fields: string) => `---\n${fields}\n---\n\nText.\n`;

// Checks that span a file's name and its fields run in the loader, so only a real sync sees them.
describe('the loaders', { timeout: 60_000 }, () => {
  test('refuse an edition whose date is not its file name', () => {
    const { status, output } = buildWith(
      'vydani/2026-11-25.md',
      front('title: X\ndate: "2026-11-24"\nlang: cs\ndescription: Y\ntags: []'),
    );
    expect(status).not.toBe(0);
    expect(output).toContain('date is "2026-11-24", but the file is named 2026-11-25.md');
  });

  test('refuse an edition not named by a date', () => {
    const { status, output } = buildWith('vydani/posledni.md', front('title: X'));
    expect(status).not.toBe(0);
    expect(output).toContain('an edition is named by its date, YYYY-MM-DD.md');
  });

  test('refuse a topic whose title is not its file name', () => {
    const { status, output } = buildWith(
      'temata/Válka na Ukrajině.md',
      front('title: Ukrajina\nlang: cs\ndescription: Y\ntags: []'),
    );
    expect(status).not.toBe(0);
    expect(output).toContain('title is "Ukrajina", but must be the file name, "Válka na Ukrajině"');
  });

  test('refuse two topics that share an address', () => {
    const { status, output } = buildWith(
      'temata/Valka na Ukrajine.md',
      front('title: Valka na Ukrajine\nlang: cs\ndescription: Y\ntags: []'),
    );
    expect(status).not.toBe(0);
    expect(output).toContain('share the address /temata/valka-na-ukrajine/');
  });

  test('take the sample content as it is', () => {
    expect(buildWith('vydani/.extra', '').status).toBe(0);
  });
});
