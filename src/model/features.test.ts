import { describe, expect, it } from 'vitest';
import { mkLine as L, mkSection as S, mkSong } from './build';
import { repeatSection } from './edit';
import { agoText, lastUsedDate, lastUsedLines } from './lastUsed';
import { assignSlot, newLineup, peopleOf, setPerson } from './lineup';
import { lyricMatch, plainText } from './lyricSearch';

const song = () =>
  mkSong({
    title: 'Amazing Grace',
    sections: [
      S('Verse 1', L('Amazing grace, how sweet the sound', ['Amazing', 'G'], ['sweet', 'G7']), L('That saved a wretch like me', ['That', 'C'])),
      S('Chorus', L('Praise Him, praise Him', ['Praise', 'D'])),
    ],
  });

describe('repeat a section', () => {
  it('copies the lyrics and chords right after the section, with new ids', () => {
    const s = song();
    const out = repeatSection(s, s.sections[0]!.id);
    expect(out.sections.map((x) => x.label)).toEqual(['Verse 1', 'Verse 1 (repeat)', 'Chorus']);
    const [a, b] = out.sections;
    expect(b!.lines.map((l) => l.lyrics)).toEqual(a!.lines.map((l) => l.lyrics));
    expect(b!.lines[0]!.chords.map((c) => [c.at, c.text])).toEqual(a!.lines[0]!.chords.map((c) => [c.at, c.text]));
    const ids = out.sections.flatMap((x) => [x.id, ...x.lines.flatMap((l) => [l.id, ...l.chords.map((c) => c.id)])]);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('changing the copy does not change the original', () => {
    const s = song();
    const out = repeatSection(s, s.sections[1]!.id);
    out.sections[2]!.lines[0]!.chords[0]!.text = 'A';
    expect(out.sections[1]!.lines[0]!.chords[0]!.text).toBe('D');
  });
  it('does nothing for an unknown section', () => {
    const s = song();
    expect(repeatSection(s, 'nope')).toBe(s);
  });
});

describe('searching the lyrics', () => {
  it('ignores case, accents and punctuation', () => {
    expect(plainText('Amazing GRACE, how  sweet!')).toBe('amazing grace how sweet');
  });
  it('finds a phrase and says where', () => {
    const m = lyricMatch(song(), 'SWEET the sou');
    expect(m?.section).toBe('Verse 1');
    expect(m?.line).toBe('Amazing grace, how sweet the sound');
    expect(m && m.line.slice(m.start, m.end)).toBe('sweet the sou');
  });
  it('finds words that are far apart in one line', () => {
    expect(lyricMatch(song(), 'grace sound')?.line).toBe('Amazing grace, how sweet the sound');
  });
  it('finds a phrase that runs over two lines', () => {
    expect(lyricMatch(song(), 'the sound that saved')).not.toBeNull();
  });
  it('says nothing for text that is not in the song, or a single letter', () => {
    expect(lyricMatch(song(), 'hallelujah')).toBeNull();
    expect(lyricMatch(song(), 'a')).toBeNull();
  });
});

describe('last used', () => {
  const mk = (date: string, id: string) => assignSlot({ ...newLineup(date), date }, 'opening', id);
  it('is the latest line up on or before today that has the song', () => {
    const l = [mk('2026-10-04', 'a'), mk('2026-10-11', 'a'), mk('2026-11-01', 'b'), mk('2027-01-03', 'a')];
    expect(lastUsedDate('a', l, '2026-11-28')).toBe('2026-10-11');
    expect(lastUsedDate('z', l, '2026-11-28')).toBeNull();
  });
  it('says it in words', () => {
    expect(agoText('2026-10-11', '2026-11-01')).toBe('3 weeks ago');
    expect(agoText('2026-11-01', '2026-11-01')).toBe('today');
    expect(agoText('2026-10-31', '2026-11-01')).toBe('yesterday');
    expect(lastUsedLines('2026-10-11', '2026-11-01')).toEqual({ title: 'Last used - October 11, 2026', sub: '3 weeks ago · Sunday line up' });
    expect(lastUsedLines(null, '2026-11-01').title).toBe('Last used - not yet');
  });
});

describe('transition note', () => {
  it('is kept with the team of one song', () => {
    const l = setPerson(assignSlot(newLineup('2026-12-06'), 'opening', 'a'), 'opening', 'transition', 'Chorus to Bridge');
    expect(peopleOf(l, 'opening').transition).toBe('Chorus to Bridge');
    expect(peopleOf(l, 'welcome').transition).toBe('');
  });
});
