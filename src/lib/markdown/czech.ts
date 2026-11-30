// The Czech the pipeline writes into the HTML: short dates and weekdays.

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
