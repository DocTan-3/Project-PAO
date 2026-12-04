import type { Song } from './types';

/** Lower case, no accents, no punctuation: so "Amazing grace, how sweet" matches "amazing grace how sweet". */
export const plainText = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export interface LyricMatch {
  /** the section the line is in, e.g. "Verse 1" (may be empty) */
  section: string;
  /** the line as written */
  line: string;
  /** the part of the line to highlight: [start, end) in `line` */
  start: number;
  end: number;
}

/**
 * Find a phrase (or the words of it) in the lyrics of a song, for people who forgot the title.
 * A phrase that runs across the whole song's words counts; so do all the words appearing in one line.
 * Returns the first line that shows the match, or null.
 */
export function lyricMatch(song: Song, query: string): LyricMatch | null {
  const q = plainText(query);
  if (q.length < 2) return null;
  const words = q.split(' ');
  const lines = song.sections.flatMap((sec) => sec.lines.map((line) => ({ section: sec.label, text: line.lyrics })));
  // 1) the whole phrase inside one line
  for (const l of lines) {
    const idx = locate(l.text, q);
    if (idx) return { section: l.section, line: l.text, ...idx };
  }
  // 2) every word somewhere in the same line
  for (const l of lines) {
    const p = plainText(l.text);
    if (words.every((w) => p.includes(w))) {
      const idx = locate(l.text, words[0]!);
      return { section: l.section, line: l.text, start: idx?.start ?? 0, end: idx?.end ?? 0 };
    }
  }
  // 3) the phrase runs over the end of one line into the next
  for (let i = 0; i + 1 < lines.length; i++) {
    const joined = plainText(`${lines[i]!.text} ${lines[i + 1]!.text}`);
    if (joined.includes(q)) return { section: lines[i]!.section, line: lines[i]!.text, start: 0, end: 0 };
  }
  return null;
}

/** Where the plain phrase sits in the original line (character positions), so it can be highlighted. */
function locate(line: string, plainQuery: string): { start: number; end: number } | null {
  const first = plainQuery.split(' ')[0]!;
  const map: number[] = []; // index in the plain text -> index in the original
  let plain = '';
  for (let i = 0; i < line.length; i++) {
    const c = plainText(line[i]!);
    if (c === '') {
      if (plain.length > 0 && !plain.endsWith(' ')) {
        plain += ' ';
        map.push(i);
      }
      continue;
    }
    for (const ch of c) {
      plain += ch;
      map.push(i);
    }
  }
  const at = plain.indexOf(plainQuery);
  if (at >= 0) return { start: map[at]!, end: (map[at + plainQuery.length - 1] ?? line.length - 1) + 1 };
  if (plainQuery !== first && plain.includes(first)) {
    const a = plain.indexOf(first);
    return { start: map[a]!, end: (map[a + first.length - 1] ?? 0) + 1 };
  }
  return null;
}
