import { describe, expect, it } from 'vitest';
import { WHATS_NEW, isNewer, lineupChangeLines, songChangeLines, whatsNewSince } from './whatsnew';

describe("What's New wording", () => {
  it('names 1 to 3 added songs', () => {
    expect(songChangeLines(['Holy, Holy, Holy'], 0, 0)).toEqual(['“Holy, Holy, Holy” has been added.']);
    expect(songChangeLines(['A', 'B', 'C'], 0, 0)).toHaveLength(3);
  });
  it('only counts when more than 3 were added', () => {
    expect(songChangeLines(['A', 'B', 'C', 'D'], 0, 0)).toEqual(['4 songs were added.']);
    expect(songChangeLines(Array.from({ length: 12 }, (_, i) => String(i)), 0, 0)).toEqual(['12 songs were added.']);
  });
  it('adds updated and removed counts', () => {
    expect(songChangeLines([], 1, 2)).toEqual(['1 song was updated.', '2 songs were removed.']);
    expect(songChangeLines([], 0, 0)).toEqual([]);
  });
  it('line ups are named by date', () => {
    expect(lineupChangeLines(['Sunday, December 6'], 1, 0)).toEqual(['The Sunday, December 6 line up has been added.', '1 line up was updated.']);
    expect(lineupChangeLines(['a', 'b', 'c', 'd'], 0, 0)).toEqual(['4 line ups were added.']);
  });
});

describe('what is new in the app', () => {
  it('compares versions', () => {
    expect(isNewer('0.7.1', '0.7.0')).toBe(true);
    expect(isNewer('0.7.0', '0.7.0')).toBe(false);
    expect(isNewer('0.10.0', '0.9.9')).toBe(true);
    expect(isNewer('0.6.5', '0.7.0')).toBe(false);
  });
  it('shows every version since the one before, newest first', () => {
    expect(Object.keys(WHATS_NEW)).toEqual(expect.arrayContaining(['0.7.0', '0.7.1']));
    expect(whatsNewSince('0.6.5', '0.7.1').map((g) => g.title)).toEqual(['App 0.7.1', 'App 0.7.0']);
    expect(whatsNewSince('0.7.0', '0.7.1').map((g) => g.title)).toEqual(['App 0.7.1']);
    expect(whatsNewSince('0.7.1', '0.7.1')).toEqual([]);
  });
  it('does not show versions newer than the one installed', () => {
    expect(whatsNewSince('0.6.5', '0.7.0').map((g) => g.title)).toEqual(['App 0.7.0']);
  });
});
