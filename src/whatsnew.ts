/** What each app version added, shown once after an update ("What's New"). */
export const WHATS_NEW: Record<string, string[]> = {
  '0.7.1': [
    'The widget can be made any size, and always shows the whole line up. Pick Dark, Light or Glass in Settings.',
    'Section buttons stay marked after you tap them.',
    'Last used shows for everyone, as a plain line under the lyrics.',
    'Transition notes are for the Praise and Worship songs.',
    'New songs get a New tag, and one tap clears them all.',
  ],
  '0.7.0': [
    'Calendar: see every line up by date, and plan ahead (the admin can add one on any coming day).',
    'Search the lyrics: type words from a song when you forgot its title.',
    'Section buttons in a song: tap Verse, Chorus or Bridge to jump to it, and see the transition note.',
    'Repeat a section when editing, and a new Pre-Chorus section.',
    'Home screen widget with the songs and keys for Sunday.',
    'A short guide on the first time you open the app.',
  ],
};

/** The plain words for a song update: names for 1 to 3 songs, only a number for more. */
export function songChangeLines(added: string[], updated: number, removed: number): string[] {
  const out: string[] = [];
  if (added.length > 0 && added.length <= 3) for (const n of added) out.push(`“${n || 'Untitled'}” has been added.`);
  else if (added.length > 3) out.push(`${added.length} songs were added.`);
  if (updated > 0) out.push(`${updated} ${updated === 1 ? 'song was' : 'songs were'} updated.`);
  if (removed > 0) out.push(`${removed} ${removed === 1 ? 'song was' : 'songs were'} removed.`);
  return out;
}

/** The same for line ups, which are named by their date. */
export function lineupChangeLines(added: string[], updated: number, removed: number): string[] {
  const out: string[] = [];
  if (added.length > 0 && added.length <= 3) for (const d of added) out.push(`The ${d} line up has been added.`);
  else if (added.length > 3) out.push(`${added.length} line ups were added.`);
  if (updated > 0) out.push(`${updated} ${updated === 1 ? 'line up was' : 'line ups were'} updated.`);
  if (removed > 0) out.push(`${removed} ${removed === 1 ? 'line up was' : 'line ups were'} removed.`);
  return out;
}

const parts = (v: string): number[] => v.split('.').map((x) => parseInt(x, 10) || 0);
/** True when version a is newer than version b ("0.7.1" is newer than "0.7.0"). */
export function isNewer(a: string, b: string): boolean {
  const x = parts(a);
  const y = parts(b);
  for (let i = 0; i < 3; i++) {
    if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  }
  return false;
}

/**
 * What to show after updating the app from `before` to `current`: a group for every version in between that has
 * notes, newest first (someone who skipped a version sees both). Empty when there is nothing to say.
 */
export function whatsNewSince(before: string, current: string): { title: string; lines: string[] }[] {
  return Object.keys(WHATS_NEW)
    .filter((v) => isNewer(v, before) && !isNewer(v, current))
    .sort((a, b) => (isNewer(a, b) ? -1 : 1))
    .map((v) => ({ title: `App ${v}`, lines: WHATS_NEW[v]! }));
}
