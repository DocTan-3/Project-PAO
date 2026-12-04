import { Capacitor, registerPlugin } from '@capacitor/core';
import { type Lineup, formatDate, groupLineups, lineupEntries, todayISO } from './model/lineup';
import type { Song } from './model/types';

/** Android only: hands the home screen widget the coming line up (see LineupWidgetPlugin.java). */
const LineupWidget = registerPlugin<{ update(options: { json: string }): Promise<void> }>('LineupWidget');

const MAX_ROWS = 7;

/** The text the widget shows: the date of the next line up, and each song with its slot name and key. */
export function widgetData(lineups: Lineup[], songs: Song[], today = todayISO()): { date: string; rows: { slot: string; title: string; key: string }[]; more: string } {
  const next = groupLineups(lineups, today).upcoming[0];
  if (!next) return { date: '', rows: [], more: '' };
  const entries = lineupEntries(next, songs);
  const rows = entries.slice(0, MAX_ROWS).map((e) => ({ slot: e.label, title: e.song.title || 'Untitled', key: e.song.key ?? '' }));
  const left = entries.length - rows.length;
  return {
    date: formatDate(next.date, { weekday: 'long', month: 'short', day: 'numeric' }),
    rows,
    more: left > 0 ? `+${left} more` : '',
  };
}

/** Tell the widget what to show. Does nothing in a browser. */
export function syncWidget(lineups: Lineup[], songs: Song[]): void {
  if (!Capacitor.isNativePlatform()) return;
  LineupWidget.update({ json: JSON.stringify(widgetData(lineups, songs)) }).catch(() => undefined);
}
