import { Capacitor, registerPlugin } from '@capacitor/core';
import { type Lineup, formatDate, groupLineups, lineupEntries, todayISO } from './model/lineup';
import type { Song } from './model/types';

/** Android only: hands the home screen widget the coming line up (see LineupWidgetPlugin.java). */
const LineupWidget = registerPlugin<{ update(options: { json: string }): Promise<void> }>('LineupWidget');

const MAX_ROWS = 7;

export type WidgetLook = 'dark' | 'light' | 'glass';
export const WIDGET_LOOKS: { id: WidgetLook; label: string }[] = [
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
  { id: 'glass', label: 'Glass' },
];
const LOOK_KEY = 'pao:widget-look';

export function loadWidgetLook(): WidgetLook {
  try {
    const v = localStorage.getItem(LOOK_KEY);
    return v === 'light' || v === 'glass' ? v : 'dark';
  } catch {
    return 'dark';
  }
}

/** Choose how the widget looks (dark, light or glass); the widget is redrawn right away. */
export function setWidgetLook(look: WidgetLook): void {
  try {
    localStorage.setItem(LOOK_KEY, look);
  } catch {
    /* ignore */
  }
  dispatchEvent(new Event('pao:widget-look'));
}

/** The text the widget shows: the date of the next line up, and each song with its slot name and key. */
export function widgetData(
  lineups: Lineup[],
  songs: Song[],
  today = todayISO(),
  look: WidgetLook = 'dark',
): { date: string; dateShort: string; look: WidgetLook; rows: { slot: string; title: string; key: string }[] } {
  const next = groupLineups(lineups, today).upcoming[0];
  if (!next) return { date: '', dateShort: '', look, rows: [] };
  const entries = lineupEntries(next, songs);
  const rows = entries.slice(0, MAX_ROWS).map((e) => ({ slot: e.label, title: e.song.title || 'Untitled', key: e.song.key ?? '' }));
  return {
    date: formatDate(next.date, { weekday: 'long', month: 'short', day: 'numeric' }),
    dateShort: formatDate(next.date, { weekday: 'short', month: 'short', day: 'numeric' }),
    look,
    rows,
  };
}

/** Tell the widget what to show. Does nothing in a browser. */
export function syncWidget(lineups: Lineup[], songs: Song[]): void {
  if (!Capacitor.isNativePlatform()) return;
  LineupWidget.update({ json: JSON.stringify(widgetData(lineups, songs, todayISO(), loadWidgetLook())) }).catch(() => undefined);
}
