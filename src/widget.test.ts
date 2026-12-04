import { describe, expect, it } from 'vitest';
import { mkSong } from './model/build';
import { assignSlot, newLineup } from './model/lineup';
import { widgetData } from './widget';

describe('home screen widget text', () => {
  const songs = [mkSong({ title: 'Holy, Holy, Holy', key: 'D' }), mkSong({ title: 'Be Thou My Vision', key: 'D' }), mkSong({ title: 'No Key' })];
  it('shows the date of the next line up with each song, its slot and key', () => {
    let l = newLineup('2026-12-06');
    l = assignSlot(assignSlot(assignSlot(l, 'opening', songs[0]!.id), 'welcome', songs[1]!.id), 'praise1', songs[2]!.id);
    const w = widgetData([l], songs, '2026-12-01');
    expect(w.date).toBe('Sunday, Dec 6');
    expect(w.rows).toEqual([
      { slot: 'Opening Song', title: 'Holy, Holy, Holy', key: 'D' },
      { slot: 'Welcome Song', title: 'Be Thou My Vision', key: 'D' },
      { slot: 'Praise 1', title: 'No Key', key: '' },
    ]);
    expect(w.more).toBe('');
  });
  it('uses the soonest upcoming line up and ignores past ones', () => {
    const past = assignSlot(newLineup('2026-11-29'), 'opening', songs[0]!.id);
    const later = assignSlot(newLineup('2026-12-13'), 'opening', songs[1]!.id);
    const soon = assignSlot(newLineup('2026-12-06'), 'opening', songs[2]!.id);
    expect(widgetData([past, later, soon], songs, '2026-12-01').rows[0]?.title).toBe('No Key');
  });
  it('is empty when there is no coming line up', () => {
    expect(widgetData([], songs, '2026-12-01')).toEqual({ date: '', rows: [], more: '' });
  });
});
