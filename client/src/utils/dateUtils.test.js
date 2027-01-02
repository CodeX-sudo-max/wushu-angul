import { describe, expect, it } from 'vitest';
import { formatDisplayDate } from './dateUtils.js';

describe('formatDisplayDate', () => {
  it('formats YYYY-MM-DD strings as "D Mon YYYY" without timezone shifts', () => {
    expect(formatDisplayDate('2026-12-25')).toBe('25 Dec 2026');
    expect(formatDisplayDate('2027-01-01')).toBe('1 Jan 2027');
    expect(formatDisplayDate('2026-12-31')).toBe('31 Dec 2026');
    expect(formatDisplayDate('2027-02-14')).toBe('14 Feb 2027');
  });

  it('handles missing or invalid dates gracefully', () => {
    expect(formatDisplayDate('')).toBe('');
    expect(formatDisplayDate(null)).toBe('');
    expect(formatDisplayDate(undefined)).toBe('');
    expect(formatDisplayDate('2026-02-30')).toBe('2026-02-30');
    expect(formatDisplayDate('12-14 Dec 2026')).toBe('12-14 Dec 2026');
  });
});
