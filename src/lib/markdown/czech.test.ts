import { describe, expect, test } from 'vitest';
import { shortDate, storyCount, weekday } from './czech';

describe('the Czech of the pipeline', () => {
  test('writes a date as a ledger does', () => {
    expect(shortDate('2026-11-22')).toBe('22. 11.');
    expect(shortDate('2027-01-05')).toBe('5. 1.');
  });

  test('names the weekday in two letters', () => {
    expect(['2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28'].map(weekday)).toEqual([
      'ne', 'po', 'út', 'st', 'čt', 'pá', 'so',
    ]);
  });

  test('counts stories in the right plural', () => {
    expect([0, 1, 2, 4, 5, 11].map(storyCount)).toEqual(['0 zpráv', '1 zpráva', '2 zprávy', '4 zprávy', '5 zpráv', '11 zpráv']);
  });
});
