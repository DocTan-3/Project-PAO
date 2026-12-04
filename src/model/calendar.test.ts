import { describe, expect, it } from 'vitest';
import { monthCells, monthTitle, shiftMonth } from './calendar';

describe('calendar month', () => {
  it('starts on the right weekday (Sunday first) and lists every day', () => {
    const c = monthCells(2026, 11); // December 2026 starts on a Tuesday
    expect(c.slice(0, 3)).toEqual([null, null, '2026-12-01']); // a Tuesday
    expect(c.filter(Boolean)).toHaveLength(31);
    expect(c[c.length - 1]).toBe('2026-12-31');
  });
  it('a month that starts on Sunday has no blanks', () => {
    expect(monthCells(2026, 10)[0]).toBe('2026-11-01'); // November 2026 starts on a Sunday
  });
  it('titles and moving between months', () => {
    expect(monthTitle(2026, 11)).toBe('December 2026');
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, month0: 0 });
    expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, month0: 11 });
  });
});
