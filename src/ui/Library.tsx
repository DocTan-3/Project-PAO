import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { CATEGORIES, LANGUAGES, countByLanguage, groupSongs, isCategory, languageOf } from '../model/library';
import { type LyricMatch, lyricMatch } from '../model/lyricSearch';
import type { Category, Language, Song } from '../model/types';
import type { UpdatePlan } from '../model/pack';
import { Icon } from './icons';
import { AdminBadge, SongsPill, SongsStatus, useSongsTeam } from './TeamBar';
import { ThemeToggle } from './theme';
import { useHold } from './useHold';
import { VERSES, Verse } from './verses';

function loadLang(): Language {
  try {
    return localStorage.getItem('pao:lang') === 'tl' ? 'tl' : 'en';
  } catch {
    return 'en';
  }
}

function loadCategory(): Category | null {
  try {
    const v = localStorage.getItem('pao:category');
    return isCategory(v) ? v : null;
  } catch {
    return null;
  }
}

export function Library({
  songs,
  onOpen,
  onNew,
  onDelete,
  onMenu,
  onUpdate,
  canEdit = true,
  newIds = [],
  onSeen,
}: {
  songs: Song[];
  onOpen: (id: string) => void;
  onNew: (language: Language) => void;
  onDelete: (id: string) => void;
  onMenu: () => void;
  onUpdate: (pack: Song[], reset?: string) => Promise<UpdatePlan>;
  /** only the admin phone can add or delete songs when team updates are set up */
  canEdit?: boolean;
  /** songs from the admin that have not been opened yet (they get a New tag) */
  newIds?: string[];
  onSeen?: (ids?: string[]) => void;
}) {
  const team = useSongsTeam(songs, onUpdate);
  const [lang, setLangState] = useState<Language>(loadLang);
  const [query, setQuery] = useState('');
  // Praise / Worship / Welcome filter (null = all songs); the words open in place under the line
  const [category, setCategoryState] = useState<Category | null>(loadCategory);
  const [catOpen, setCatOpen] = useState(false);
  const setCategory = (c: Category | null) => {
    setCategoryState(c);
    setCatOpen(false);
    try {
      if (c) localStorage.setItem('pao:category', c);
      else localStorage.removeItem('pao:category');
    } catch {
      /* ignore */
    }
  };
  // Deleting takes two taps (hosted pages cannot show confirm dialogs).
  const [confirmId, setConfirmId] = useState<string | null>(null);

  // press and hold a song to delete it
  const hold = useHold((id) => setConfirmId(id));

  const setLang = (l: Language) => {
    setLangState(l);
    setConfirmId(null);
    try {
      localStorage.setItem('pao:lang', l);
    } catch {
      /* ignore */
    }
  };

  const q = query.trim().toLowerCase();
  const catOk = (s: Song) => !category || s.category === category;
  const inTitle = (s: Song) => `${s.title} ${s.artist}`.toLowerCase().includes(q);
  // songs whose title or artist match, and (for someone who forgot the title) songs whose lyrics match
  const titleSongs = useMemo(() => songs.filter((s) => (!q || inTitle(s)) && catOk(s)), [songs, q, category]);
  const lyricHits = useMemo(
    () =>
      q.length >= 2
        ? songs.filter((s) => catOk(s) && !inTitle(s)).flatMap((s) => {
            const m = lyricMatch(s, query);
            return m ? [{ song: s, m }] : [];
          })
        : [],
    [songs, q, category],
  );
  const counts = countByLanguage([...titleSongs, ...lyricHits.map((h) => h.song)]);
  const groups = useMemo(() => groupSongs(titleSongs, lang), [titleSongs, lang]);
  const titleInLang = groups.flatMap((g) => g.songs);
  const lyricInLang = lyricHits.filter((h) => languageOf(h.song) === lang);
  const nothing = groups.length === 0 && lyricInLang.length === 0;
  const langLabel = LANGUAGES.find((l) => l.id === lang)!.label;
  const other = LANGUAGES.find((l) => l.id !== lang)!;
  const showRail = groups.length >= 2;

  // the top block (title, search, English/Tagalog) stays pinned; the letter headings stick just beneath it
  const pinRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = pinRef.current;
    const root = rootRef.current;
    if (!el || !root) return;
    const set = () => root.style.setProperty('--lib-head-h', `${el.offsetHeight}px`);
    const ro = new ResizeObserver(set);
    ro.observe(el);
    set();
    return () => ro.disconnect();
  }, []);

  /** where the matching words are, shown under the title: "Verse 1 · …how sweet the sound" */
  const snippet = (m: LyricMatch) => {
    const from = Math.max(0, m.start - 24);
    const to = Math.min(m.line.length, m.end + 40);
    const hit = m.end > m.start;
    return (
      <>
        {m.section ? `${m.section} · ` : ''}
        {from > 0 ? '…' : ''}
        {hit ? m.line.slice(from, m.start) : m.line.slice(0, 64)}
        {hit && <mark>{m.line.slice(m.start, m.end)}</mark>}
        {hit ? m.line.slice(m.end, to) : ''}
        {hit && to < m.line.length ? '…' : ''}
      </>
    );
  };

  const card = (s: Song, m?: LyricMatch) => (
    <li key={s.id} class="lib-item">
      {confirmId === s.id ? (
        <div class="confirm" role="alertdialog" aria-label={`Delete ${s.title || 'Untitled'}?`}>
          <span>Delete “{s.title || 'Untitled'}” for good?</span>
          <button class="btn danger" onClick={() => { setConfirmId(null); onDelete(s.id); }}>Delete</button>
          <button class="btn" onClick={() => setConfirmId(null)}>Keep it</button>
        </div>
      ) : (
        <button
          class={`song-card${hold.pressing === s.id ? ' pressing' : ''}`}
          {...(canEdit ? hold.bind(s.id) : {})}
          onKeyDown={(e) => {
            if (canEdit && (e.key === 'Delete' || e.key === 'Backspace')) {
              e.preventDefault();
              setConfirmId(s.id);
            }
          }}
          onClick={() => {
            if (!canEdit || !hold.consumeClick()) { try { sessionStorage.setItem('pao:from', ''); } catch { /* ignore */ } onSeen?.([s.id]); onOpen(s.id); } // the press that opened the delete prompt must not also open the song
          }}
          aria-label={`${s.title || 'Untitled'}${s.artist ? `, ${s.artist}` : ''}.${canEdit ? ' Press and hold, or press Delete, to delete.' : ''}`}
        >
          <span class={`keybadge${s.key ? '' : ' none'}`}>{s.key ?? '–'}</span>
          <span>
            <span class="t">{s.title || 'Untitled'}{newIds.includes(s.id) && <span class="new-tag">New</span>}</span>
            {m ? <span class="a snip">{snippet(m)}</span> : <span class="a">{s.artist || 'No artist'}</span>}
          </span>
          <span class="chev"><Icon name="next" size={20} /></span>
        </button>
      )}
    </li>
  );

  return (
    <main class={`library${showRail ? ' has-rail' : ''}`} ref={rootRef}>
      <div class="lib-pinned" ref={pinRef}>
      <div class="lib-top">
        <div class="brand">
          <button class="btn icon ghost menu-btn" onClick={onMenu} aria-label="Open menu"><Icon name="menu" /></button>
          Songs
          <AdminBadge />
        </div>
        <div class="lib-actions">
          <ThemeToggle />
        </div>
      </div>

      {songs.length > 0 && (
        <label class="search">
          <Icon name="search" size={20} />
          <input
            id="song-search"
            type="search"
            placeholder="Search songs or artists"
            value={query}
            autocomplete="off"
            onInput={(e) => setQuery((e.currentTarget as HTMLInputElement).value)}
            aria-label="Search songs"
          />
        </label>
      )}

      <div class="lang-tabs" role="tablist" aria-label="Song language">
        {LANGUAGES.map((l) => (
          <button
            key={l.id}
            role="tab"
            id={`tab-${l.id}`}
            aria-selected={lang === l.id}
            class={`lang-tab${lang === l.id ? ' on' : ''}`}
            onClick={() => setLang(l.id)}
          >
            {l.label}
            <span class="lang-count">{counts[l.id]}</span>
          </button>
        ))}
      </div>

      <SongsPill team={team} />
      </div>

      <SongsStatus team={team} />
      <Verse id="songs-verse" text={VERSES.songs} />

      {nothing && (
        <div class="empty" role="tabpanel">
          {q || category ? (
            <>
              <h2>
                {q ? <>No {langLabel} songs match “{query}”</> : <>No {category} {langLabel} songs yet</>}
              </h2>
              {counts[other.id] > 0 ? (
                <button class="btn" onClick={() => setLang(other.id)}>
                  Show {counts[other.id]} in {other.label}
                </button>
              ) : (
                <p>Try a different title or artist.</p>
              )}
            </>
          ) : (
            <>
              <div class="art"><Icon name="note" size={34} /></div>
              <h2>No {langLabel} songs yet</h2>
              <p>Tap New song to write one. It will be added to the {langLabel} list.</p>
            </>
          )}
        </div>
      )}

      <div class="cat-filter">
        <div class="cat-rule">
          <i aria-hidden="true" />
          <button
            type="button"
            class="cat-toggle"
            id="cat-toggle"
            aria-expanded={catOpen}
            aria-controls="cat-words"
            onClick={() => setCatOpen((o) => !o)}
          >
            {category ? CATEGORIES.find((c) => c.id === category)!.label : 'Category'} {catOpen ? '▴' : '▾'}
          </button>
        </div>
        {catOpen && (
          <div class="cat-words" id="cat-words" role="group" aria-label="Category">
            <button type="button" id="cat-all" aria-pressed={category === null} onClick={() => setCategory(null)}>All</button>
            {CATEGORIES.map((c) => (
              <button type="button" key={c.id} id={`filter-${c.id}`} aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>{c.label}</button>
            ))}
          </div>
        )}
      </div>

      {(() => {
        const n = newIds.filter((id) => songs.some((x) => x.id === id)).length;
        return n > 0 ? (
          <p class="new-line" id="new-line">
            <span>{n} new {n === 1 ? 'song' : 'songs'}</span>
            <button type="button" id="mark-seen" onClick={() => onSeen?.()}>Mark all as seen</button>
          </p>
        ) : null;
      })()}

      <div role="tabpanel" aria-labelledby={`tab-${lang}`}>
        {q && (
          <>
            <h2 class="group-title" id="title-matches">
              Title and artist <span class="letter-count">{titleInLang.length}</span>
            </h2>
            {titleInLang.length > 0 ? <ul class="lib-list">{titleInLang.map((s) => card(s))}</ul> : <p class="section-empty">No matches</p>}
            <h2 class="group-title" id="lyric-matches">
              In the lyrics <span class="letter-count">{lyricInLang.length}</span>
            </h2>
            {lyricInLang.length > 0 ? <ul class="lib-list">{lyricInLang.map((h) => card(h.song, h.m))}</ul> : <p class="section-empty">No matches</p>}
          </>
        )}
        {!q && groups.map((g) => (
          <section class="letter-group" key={g.letter}>
            <h2 class="letter-head" id={`letter-${lang}-${g.letter}`}>
              <span class="letter">{g.letter}</span>
              <span class="letter-count">{g.songs.length}</span>
            </h2>
            <ul class="lib-list">
              {g.songs.map((s) => card(s))}
            </ul>
          </section>
        ))}
      </div>

      {canEdit && (
      <button class="fab" onClick={() => onNew(lang)} aria-label={`New ${langLabel} song`} title={`New ${langLabel} song`}>
        <Icon name="plus" size={26} />
      </button>
      )}
    </main>
  );
}
