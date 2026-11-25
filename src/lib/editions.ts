// The editions as the pages see them: in order, numbered, and their dates written the Czech way.
// An edition is named by its publication date (the morning it comes out); its news are from the
// day before, its "news day". docs/content.md states both rules.

/** The least the functions here need of an edition: its id, which is its date, YYYY-MM-DD. */
interface Dated {
  id: string;
}

/** Oldest first: edition č. 1 first. Dates written YYYY-MM-DD sort as text. */
export const oldestFirst = <T extends Dated>(editions: T[]): T[] => [...editions].sort((a, b) => a.id.localeCompare(b.id));

export const newestFirst = <T extends Dated>(editions: T[]): T[] => oldestFirst(editions).reverse();

/**
 * The edition numbers, by date: the oldest is 1. Not stored anywhere, so an edition added for an
 * earlier day renumbers the later ones (docs/content.md).
 */
export function numbering(editions: Dated[]): Map<string, number> {
  return new Map(oldestFirst(editions).map((edition, i) => [edition.id, i + 1]));
}

// ---------------------------------------------------------------- dates in Czech

// A day is handled at midnight UTC throughout, so the weekday never depends on the build's time zone.
const parse = (day: string) => new Date(`${day}T00:00:00Z`);

/** The day before: the news day of the edition dated `day`. */
export function dayBefore(day: string): string {
  const date = parse(day);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

// Indexed by getUTCDay(), Sunday first.
const WEEKDAYS = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];
const WEEKDAYS_SHORT = ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so'];
// "from Tuesday": the genitive, with z or ze as Czech says it before that word.
const FROM_WEEKDAY = ['z neděle', 'z pondělí', 'z úterý', 'ze středy', 'ze čtvrtka', 'z pátku', 'ze soboty'];
const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
// The genitive, as in "25. listopadu".
const OF_MONTH = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];

const parts = (day: string) => {
  const date = parse(day);
  return { d: date.getUTCDate(), m: date.getUTCMonth(), y: date.getUTCFullYear(), wd: date.getUTCDay() };
};

/** `25. 11.` */
export function shortDate(day: string): string {
  const { d, m } = parts(day);
  return `${d}. ${m + 1}.`;
}

/** `25. 11. 2026` */
export function numericDate(day: string): string {
  const { y } = parts(day);
  return `${shortDate(day)} ${y}`;
}

/** `středa 25. listopadu 2026`; the spaces inside the date don't break. */
export function longDate(day: string): string {
  const { d, m, y, wd } = parts(day);
  return `${WEEKDAYS[wd]} ${d}. ${OF_MONTH[m]} ${y}`;
}

/** `středa` */
export const weekday = (day: string) => WEEKDAYS[parts(day).wd]!;

/** `st`, as in the archive ledger. */
export const weekdayShort = (day: string) => WEEKDAYS_SHORT[parts(day).wd]!;

/** `ze středy`, as in "vydání č. 4 ze středy 25. 11." */
export const fromWeekday = (day: string) => FROM_WEEKDAY[parts(day).wd]!;

/** `listopad 2026`, an archive month's heading. */
export function monthName(day: string): string {
  const { m, y } = parts(day);
  return `${MONTHS[m]} ${y}`;
}

/** Groups items, already in order, by the month of their day (`dayOf`), keeping the order. */
export function byMonth<T>(items: T[], dayOf: (item: T) => string): { month: string; items: T[] }[] {
  const groups: { month: string; items: T[] }[] = [];
  for (const item of items) {
    const month = monthName(dayOf(item));
    const last = groups.at(-1);
    if (last?.month === month) last.items.push(item);
    else groups.push({ month, items: [item] });
  }
  return groups;
}

// ---------------------------------------------------------------- counting in Czech

/** Czech has three plural forms: 1 zpráva, 2–4 zprávy, 0 and 5+ zpráv. */
export function plural(n: number, one: string, few: string, many: string): string {
  return `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
}

export const storiesCount = (n: number) => plural(n, 'zpráva', 'zprávy', 'zpráv');

// ---------------------------------------------------------------- times

/**
 * A moment as Prague's wall clock shows it: `25. 11. 2026 v 6:02`. The build runs on a server in
 * whatever zone; the readers are in Prague.
 */
export function pragueTime(moment: Date): string {
  const f = new Intl.DateTimeFormat('cs-CZ', {
    timeZone: 'Europe/Prague',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).formatToParts(moment);
  const get = (type: string) => f.find((p) => p.type === type)?.value ?? '';
  return `${get('day')}. ${get('month')}. ${get('year')} v ${get('hour')}:${get('minute')}`;
}

/**
 * When an edition comes out: 6:00 in Prague on its date, whether winter or summer time. The feed
 * dates its items with this.
 */
export function publishedAt(day: string): Date {
  // Prague's offset at noon that day, "GMT+01:00" or "GMT+02:00"; 6:00 is never in a DST gap.
  const name = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Prague', timeZoneName: 'longOffset' })
    .formatToParts(new Date(`${day}T12:00:00Z`))
    .find((p) => p.type === 'timeZoneName')?.value;
  const offset = name?.replace('GMT', '') || '+00:00';
  return new Date(`${day}T06:00:00${offset}`);
}
