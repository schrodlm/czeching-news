// The forms a front-matter field can take, shared by the collections in src/content.config.ts.
// Each schema carries its own message, written to follow the field's name, so Astro prints
// "**date**: must be a date written "YYYY-MM-DD", in quotes" next to the file.
import { z } from 'astro/zod';

/** The message for a field that is missing or has the wrong type, given the form it should take. */
export function expected(form: string) {
  return (issue: { input?: unknown }) => (issue.input === undefined ? `is required: ${form}` : `must be ${form}`);
}

/** Text that isn't empty. */
export const text = z
  .string({ error: expected('text') })
  .trim()
  .min(1, { error: 'must not be empty' });

/** Text on a single line, such as a one-line description. */
export const line = text.refine((value) => !value.includes('\n'), { error: 'must fit on one line' });

/** The site is Czech throughout; a page in another language is a mistake, not a feature. */
export const lang = z.literal('cs', { error: expected('cs') });

/** A list of tags, possibly empty. YAML's `tags: [a, b]` and a dash list are both lists. */
export const tags = z.array(text, { error: expected('a list of tags, [] for none') });

/** A day written YYYY-MM-DD that exists in the calendar (no 2026-02-30). */
export function isDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/**
 * A day written "YYYY-MM-DD", kept as that text. It must be quoted: YAML reads an unquoted date
 * as a timestamp, which then depends on time zones, so we refuse it and say why.
 */
export const day = z.unknown().transform((value, ctx) => {
  if (typeof value === 'string' && isDay(value)) return value;
  const message =
    value instanceof Date
      ? 'must be in quotes: date: "YYYY-MM-DD" (unquoted, YAML reads it as a timestamp)'
      : expected('a date written "YYYY-MM-DD", in quotes')({ input: value });
  ctx.addIssue({ code: 'custom', message });
  return z.NEVER;
});

/**
 * An object that takes only the fields it names. Every other field fails with its own name,
 * where Zod's strict objects would report them together, without a field to point at.
 */
export function strict<S extends z.core.$ZodLooseShape>(shape: S, what: string) {
  const unknownField = z.custom<never>(() => false, {
    error: `is not a field ${what} takes (see docs/content.md)`,
  });
  return z.object(shape).catchall(unknownField) as unknown as z.ZodObject<z.core.util.Writeable<S>, z.core.$strict>;
}
