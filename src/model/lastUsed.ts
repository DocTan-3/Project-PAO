import { type Lineup, SLOT_ORDER, formatDate, isISODate } from './lineup';

/** The date of the most recent line up (today or earlier) that has this song, or null if it was never used. */
export function lastUsedDate(songId: string, lineups: Lineup[], today: string): string | null {
  let best: string | null = null;
  for (const l of lineups) {
    if (!isISODate(l.date) || l.date > today) continue;
    if (!SLOT_ORDER.some((k) => l.slots[k] === songId)) continue;
    if (best === null || l.date > best) best = l.date;
  }
  return best;
}

const day = (iso: string): number => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000;

/** "today", "yesterday", "5 days ago", "3 weeks ago", "2 months ago", "1 year ago". */
export function agoText(iso: string, today: string): string {
  const d = Math.max(0, day(today) - day(iso));
  if (d === 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 14) return `${d} days ago`;
  if (d < 60) return `${Math.floor(d / 7)} weeks ago`;
  if (d < 365) return `${Math.floor(d / 30)} months ago`;
  const y = Math.floor(d / 365);
  return y === 1 ? '1 year ago' : `${y} years ago`;
}

/** The two lines of the Last used box: "Last used - October 11, 2026" and "3 weeks ago · Sunday line up". */
export function lastUsedLines(date: string | null, today: string): { title: string; sub: string } {
  if (!date) return { title: 'Last used - not yet', sub: 'This song has not been in a line up' };
  return {
    title: `Last used - ${formatDate(date, { month: 'long', day: 'numeric', year: 'numeric' })}`,
    sub: `${agoText(date, today)} · ${formatDate(date, { weekday: 'long' })} line up`,
  };
}
