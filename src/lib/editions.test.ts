import { describe, expect, it } from 'vitest';
import {
  byMonth,
  dayBefore,
  fromWeekday,
  longDate,
  monthName,
  newestFirst,
  numbering,
  publishedAt,
  shortDate,
  storiesCount,
  weekdayShort,
} from './editions';
import { withBase } from './site';

const eds = ['2026-11-25', '2026-10-31', '2026-11-01', '2026-11-24'].map((id) => ({ id }));

describe('the editions in order', () => {
  it('numbers them by date, the oldest 1', () => {
    expect([...numbering(eds)]).toEqual([
      ['2026-10-31', 1],
      ['2026-11-01', 2],
      ['2026-11-24', 3],
      ['2026-11-25', 4],
    ]);
  });

  it('groups the archive by month, newest first', () => {
    expect(byMonth(newestFirst(eds), (e) => e.id).map((g) => [g.month, g.items.length])).toEqual([
      ['listopad 2026', 3],
      ['říjen 2026', 1],
    ]);
  });
});

describe('dates in Czech', () => {
  it('takes the news day as the day before, across a month', () => {
    expect(dayBefore('2026-11-25')).toBe('2026-11-24');
    expect(dayBefore('2026-03-01')).toBe('2026-02-28');
  });

  it('writes the forms the pages use', () => {
    expect(longDate('2026-11-25')).toBe('středa 25. listopadu 2026');
    expect(shortDate('2026-11-05')).toBe('5. 11.');
    expect(weekdayShort('2026-11-22')).toBe('ne');
    expect(fromWeekday('2026-11-25')).toBe('ze středy');
    expect(fromWeekday('2026-11-24')).toBe('z úterý');
    expect(monthName('2026-01-10')).toBe('leden 2026');
  });

  it('publishes at 6:00 Prague time, winter and summer', () => {
    expect(publishedAt('2026-11-25').toISOString()).toBe('2026-11-25T05:00:00.000Z');
    expect(publishedAt('2026-07-01').toISOString()).toBe('2026-07-01T04:00:00.000Z');
  });

  it('counts stories with the three Czech plurals', () => {
    expect([0, 1, 2, 4, 5, 11].map(storiesCount)).toEqual(['0 zpráv', '1 zpráva', '2 zprávy', '4 zprávy', '5 zpráv', '11 zpráv']);
  });
});

describe('withBase', () => {
  it('puts the base in front of site addresses only', () => {
    expect(withBase('/', '/czeching-news/')).toBe('/czeching-news/');
    expect(withBase('/vydani/2026-11-25/', '/czeching-news/')).toBe('/czeching-news/vydani/2026-11-25/');
    expect(withBase('https://example.com/', '/czeching-news/')).toBe('https://example.com/');
  });
});
