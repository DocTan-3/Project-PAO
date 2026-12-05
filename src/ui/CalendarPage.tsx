import { useMemo, useState } from 'preact/hooks';
import { monthCells, monthTitle, shiftMonth } from '../model/calendar';
import { type Lineup, SLOT_ORDER, formatDate, groupLineups, slotLabel, todayISO } from '../model/lineup';
import type { Song } from '../model/types';
import { Icon } from './icons';
import { ThemeToggle } from './theme';
import { VERSES, Verse } from './verses';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/**
 * Plan ahead and look back: a month grid with a dot on every day that has a line up. Tap a day to see its songs.
 * The admin can start a new line up on a day that has none; everyone else can only look.
 */
export function CalendarPage({
  lineups,
  songs,
  canEdit,
  onMenu,
  onOpen,
  onCreate,
}: {
  lineups: Lineup[];
  songs: Song[];
  canEdit: boolean;
  onMenu: () => void;
  onOpen: (id: string) => void;
  onCreate: (date: string) => void;
}) {
  const today = todayISO();
  // start on the next line up (or today)
  const start = useMemo(() => groupLineups(lineups, today).upcoming[0]?.date ?? today, []);
  const [selected, setSelected] = useState(start);
  const [view, setView] = useState({ year: +start.slice(0, 4), month0: +start.slice(5, 7) - 1 });
  const byId = useMemo(() => new Map(songs.map((x) => [x.id, x])), [songs]);
  const byDate = useMemo(() => {
    const m = new Map<string, Lineup[]>();
    for (const l of lineups) m.set(l.date, [...(m.get(l.date) ?? []), l]);
    return m;
  }, [lineups]);
  const cells = monthCells(view.year, view.month0);
  const day = byDate.get(selected) ?? [];
  const go = (by: number) => setView((v) => shiftMonth(v.year, v.month0, by));

  return (
    <main class="library calendar-page">
      <div class="lib-pinned">
        <div class="lib-top">
          <div class="brand">
            <button class="btn icon ghost menu-btn" onClick={onMenu} aria-label="Open menu"><Icon name="menu" /></button>
            Calendar
          </div>
          <div class="lib-actions"><ThemeToggle /></div>
        </div>
      </div>

      <Verse id="calendar-verse" text={VERSES.calendar} />

      <div class="cal-head">
        <button class="btn icon ghost" id="cal-prev" onClick={() => go(-1)} aria-label="Previous month"><Icon name="back" /></button>
        <h2 id="cal-title">{monthTitle(view.year, view.month0)}</h2>
        <button class="btn icon ghost" id="cal-next" onClick={() => go(1)} aria-label="Next month"><Icon name="next" /></button>
      </div>

      <div class="cal-grid" role="grid" aria-label={monthTitle(view.year, view.month0)}>
        {WEEKDAYS.map((d, i) => (
          <span class="cal-dow" key={i} aria-hidden="true">{d}</span>
        ))}
        {cells.map((iso, i) =>
          iso === null ? (
            <span key={`b${i}`} class="cal-blank" />
          ) : (
            <button
              key={iso}
              type="button"
              class={`cal-day${byDate.has(iso) ? ' has' : ''}${iso === today ? ' today' : ''}${iso === selected ? ' sel' : ''}`}
              data-date={iso}
              aria-pressed={iso === selected}
              aria-label={`${formatDate(iso, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}${byDate.has(iso) ? ', has a line up' : ''}`}
              onClick={() => setSelected(iso)}
            >
              {Number(iso.slice(8))}
            </button>
          ),
        )}
      </div>

      <section class="cal-day-panel" id="cal-day" aria-live="polite">
        <h3>{formatDate(selected, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</h3>
        {day.length === 0 ? (
          <>
            <p class="muted">No line up on this day.</p>
            {canEdit && selected >= today && (
              <button class="btn primary" id="cal-new" onClick={() => onCreate(selected)}>
                <Icon name="plus" size={18} />
                New line up for this day
              </button>
            )}
          </>
        ) : (
          day.map((l) => {
            // every place in the line up is listed; an empty one shows a dash (Response only when it is used)
            const rows = SLOT_ORDER.filter((k) => k !== 'response' || l.slots.response).map((k) => ({ key: k, song: l.slots[k] ? byId.get(l.slots[k]!) : undefined }));
            return (
              <div class="cal-lineup" key={l.id}>
                {rows.map((r) => (
                  <p key={r.key} class="cal-row">
                    <span class="cal-slot">{slotLabel(r.key)}</span>
                    <span class={`cal-title${r.song ? '' : ' empty'}`}>{r.song ? r.song.title || 'Untitled' : '—'}</span>
                    {r.song?.key && <span class="cal-key">{r.song.key}</span>}
                  </p>
                ))}
                <button class="btn" id="cal-open" onClick={() => onOpen(l.id)}>
                  {canEdit ? 'Open and edit the line up' : 'Open the line up'}
                  <Icon name="next" size={18} />
                </button>
              </div>
            );
          })
        )}
      </section>
    </main>
  );
}
