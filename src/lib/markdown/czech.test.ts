import { describe, expect, test } from 'vitest';
import { shortDate, weekday } from './czech';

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
});
