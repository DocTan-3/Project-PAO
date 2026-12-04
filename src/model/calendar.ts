import { toISODate } from './lineup';

/** The days of a month for a Sunday-first calendar grid: blanks (null) before the 1st, then every date as "YYYY-MM-DD". */
export function monthCells(year: number, month0: number): (string | null)[] {
  const first = new Date(year, month0, 1);
  const days = new Date(year, month0 + 1, 0).getDate();
  const cells: (string | null)[] = Array.from({ length: first.getDay() }, () => null);
  for (let d = 1; d <= days; d++) cells.push(toISODate(new Date(year, month0, d)));
  return cells;
}

/** "December 2026" */
export const monthTitle = (year: number, month0: number): string =>
  new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date(year, month0, 1));

/** The month before or after: { year, month0 }, handling the turn of the year. */
export function shiftMonth(year: number, month0: number, by: number): { year: number; month0: number } {
  const d = new Date(year, month0 + by, 1);
  return { year: d.getFullYear(), month0: d.getMonth() };
}
