// The Czech the pipeline writes into the HTML: short dates, weekdays, and the plural of "zpráva".

const WEEKDAYS = ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so'] as const;

/** `2026-11-22` → `22. 11.`, the date as a Czech ledger writes it. */
export function shortDate(day: string): string {
  const [, month, date] = day.split('-').map(Number);
  return `${date}. ${month}.`;
}

/** `2026-11-22` → `ne`, the weekday's two-letter abbreviation. */
export function weekday(day: string): string {
  return WEEKDAYS[new Date(`${day}T12:00:00Z`).getUTCDay()]!;
}

/** `1 zpráva`, `2 zprávy` … `4 zprávy`, `5 zpráv`, and `0 zpráv`. */
export function storyCount(n: number): string {
  if (n === 1) return '1 zpráva';
  if (n >= 2 && n <= 4) return `${n} zprávy`;
  return `${n} zpráv`;
}
