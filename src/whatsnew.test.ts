import { describe, expect, it } from 'vitest';
import { lineupChangeLines, songChangeLines } from './whatsnew';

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
