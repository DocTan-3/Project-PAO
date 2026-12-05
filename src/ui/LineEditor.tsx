import { useMemo, useRef } from 'preact/hooks';
import { indexAtX } from '../layout/indexAtX';
import { moveChord, setLyrics } from '../model/edit';
import type { Line } from '../model/types';
import { parseChord } from '../theory';
import { songFamily } from './appearance';
import { makeMeasure } from './measure';

const PAD = 12; // left padding of the lyric input, in px
const CHIP_H = 30;
const CHIP_PAD = 18; // horizontal chip padding total
const CHIP_INSET = 9; // border + padding to the left of a chip's first letter

export interface LineEditorProps {
  line: Line;
  fontPx: number;
  fontsReady: boolean;
  selectedId: string | null;
  /** a chord that is being placed but not yet added (tap marker) */
  pending: { at: number; text: string } | null;
  onSelect: (chordId: string | null) => void;
  /** the user tapped the strip: move the placement marker here (nothing is added yet) */
  onTapStrip: (at: number) => void;
  onChange: (line: Line, coalesceKey?: string) => void;
  onEnter: (caret: number) => void;
  onBackspaceAtStart: () => void;
  onRemoveLine: () => void;
  registerInput: (el: HTMLInputElement | null) => void;
  /** team members: the words cannot be changed, only the chords */
  lyricsLocked?: boolean;
}

interface Chip {
  id: string;
  text: string;
  x: number;
  ax: number; // where the chord is anchored in the lyric; the chord letter starts here
  w: number;
  level: number;
  at: number;
}

export function LineEditor(p: LineEditorProps) {
  const { line, fontPx } = p;
  const chordPx = Math.round(fontPx * 0.85);
  const measure = useMemo(() => makeMeasure(`400 ${fontPx}px ${songFamily()}`), [fontPx, p.fontsReady]);
  const measureChord = useMemo(() => makeMeasure(`700 ${chordPx}px ${songFamily()}`), [chordPx, p.fontsReady]);
  const stripRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; startX: number; moved: boolean } | null>(null);
  const chordOnlyLine = line.lyrics.length === 0;

  // Position every chip. Chord-only lines lay chips out in order; otherwise each sits at its anchor,
  // and overlapping chips are stacked onto extra levels so none is hidden.
  const { chips, levels, seqEnd } = useMemo(() => {
    const out: Chip[] = [];
    const ends: number[] = [];
    let seqX = 0;
    const ordered = line.chords
      .map((c, i) => ({ c, i }))
      .sort((a, b) => (chordOnlyLine ? a.i - b.i : a.c.at - b.c.at || a.i - b.i));
    for (const { c } of ordered) {
      const w = measureChord(c.text || '?') + CHIP_PAD;
      const ax = chordOnlyLine ? seqX : PAD + measure(line.lyrics.slice(0, c.at));
      const x = chordOnlyLine ? ax : ax - CHIP_INSET; // the chord's first letter starts at its anchor, exactly as in the reader
      let level = ends.findIndex((end) => x >= end);
      if (chordOnlyLine || level < 0) level = chordOnlyLine ? 0 : ends.length;
      ends[level] = x + w + 2;
      if (chordOnlyLine) seqX = x + w + 6;
      out.push({ id: c.id, text: c.text, x, ax, w, level, at: c.at });
    }
    return { chips: out, levels: Math.max(1, ends.length), seqEnd: seqX };
  }, [line.chords, line.lyrics, measure, measureChord, chordOnlyLine]);

  const textW = measure(line.lyrics);
  const seqW = chips.reduce((m, c) => Math.max(m, c.x + c.w), 0);
  const ghostText = p.pending?.text || '?';
  const ghostW = p.pending ? measureChord(ghostText) + CHIP_PAD + 2 : 0;
  const ghostAnchor = p.pending ? (chordOnlyLine ? seqEnd : PAD + measure(line.lyrics.slice(0, p.pending.at))) : 0;
  const ghostX = chordOnlyLine ? ghostAnchor : ghostAnchor - CHIP_INSET - 1; // + the thicker dashed border
  const innerW = Math.max(textW, seqW, ghostX + ghostW) + PAD * 2 + 80;

  const xFromPointer = (clientX: number) => clientX - stripRef.current!.getBoundingClientRect().left - PAD;

  // A tap only moves the placement marker. The chord is added when the user confirms in the toolbar.
  const tapStrip = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest('.echip')) return;
    p.onTapStrip(chordOnlyLine ? 0 : indexAtX(line.lyrics, xFromPointer(e.clientX), measure));
  };

  const onChipDown = (e: PointerEvent, id: string) => {
    e.stopPropagation();
    p.onSelect(id);
    if (chordOnlyLine) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { id, startX: e.clientX, moved: false };
  };
  const onChipMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.abs(e.clientX - d.startX) < 4) return;
    d.moved = true;
    const at = indexAtX(line.lyrics, xFromPointer(e.clientX), measure);
    const cur = line.chords.find((c) => c.id === d.id);
    if (cur && cur.at !== at) p.onChange(moveChord(line, d.id, at), `drag-${d.id}`);
  };
  const onChipUp = () => {
    drag.current = null;
  };

  // The marker for a chord that is about to be added can be dragged along the lyric too, until it is where it belongs.
  const ghostDrag = useRef(false);
  const onGhostDown = (e: PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    ghostDrag.current = true;
  };
  const onGhostMove = (e: PointerEvent) => {
    if (!ghostDrag.current || chordOnlyLine) return;
    const at = indexAtX(line.lyrics, xFromPointer(e.clientX), measure);
    if (p.pending && p.pending.at !== at) p.onTapStrip(at);
  };
  const onGhostUp = () => {
    ghostDrag.current = false;
  };

  const sel = chips.find((c) => c.id === p.selectedId);
  const rows = levels + (p.pending ? 1 : 0);
  const stripH = rows * CHIP_H + 4;

  return (
    <div class="le" data-line={line.id}>
      <div class="le-scroll">
        <div class="le-inner" style={{ width: `${innerW}px` }}>
          <div
            class="le-strip"
            ref={stripRef}
            style={{ height: `${stripH}px`, fontSize: `${chordPx}px` }}
            onClick={tapStrip}
            role="group"
            aria-label="Chords"
            title="Tap to choose where a chord goes"
          >
            {chips.map((c) => (
              <button
                key={c.id}
                type="button"
                class={`echip${c.id === p.selectedId ? ' sel' : ''}${c.text && !parseChord(c.text) ? ' odd' : ''}`}
                style={{ left: `${c.x}px`, top: `${c.level * CHIP_H + 2}px`, height: `${CHIP_H - 4}px` }}
                onPointerDown={(e) => onChipDown(e, c.id)}
                onPointerMove={onChipMove}
                onPointerUp={onChipUp}
                onPointerCancel={onChipUp}
              >
                {c.text || '?'}
              </button>
            ))}
            {p.pending && (
              <>
                <span
                  class="echip ghost"
                  style={{ left: `${ghostX}px`, top: `${levels * CHIP_H + 2}px`, height: `${CHIP_H - 4}px` }}
                  aria-label="Chord to be added here: drag to move it"
                  onPointerDown={onGhostDown}
                  onPointerMove={onGhostMove}
                  onPointerUp={onGhostUp}
                  onPointerCancel={onGhostUp}
                >
                  {ghostText}
                </span>
                {!chordOnlyLine && (
                  <span class="le-pointer" style={{ left: `${ghostAnchor}px`, top: `${levels * CHIP_H + CHIP_H - 2}px` }} />
                )}
              </>
            )}
            {sel && !chordOnlyLine && !p.pending && (
              <span class="le-guide" style={{ left: `${sel.ax}px`, top: `${stripH - 2}px` }} />
            )}
          </div>
          <input
            class="le-input"
            ref={(el) => p.registerInput(el)}
            style={{ fontSize: `${fontPx}px` }}
            value={line.lyrics}
            placeholder={line.chords.length ? '' : 'Lyrics…'}
            autocomplete="off"
            autocapitalize="sentences"
            spellcheck={false}
            enterkeyhint="next"
            readOnly={p.lyricsLocked}
            aria-readonly={p.lyricsLocked}
            onInput={(e) => p.onChange(setLyrics(line, (e.currentTarget as HTMLInputElement).value), `lyrics-${line.id}`)}
            onKeyDown={(e) => {
              if (p.lyricsLocked) return;
              const el = e.currentTarget as HTMLInputElement;
              if (e.key === 'Enter') {
                e.preventDefault();
                p.onEnter(el.selectionStart ?? el.value.length);
              } else if (e.key === 'Backspace' && el.selectionStart === 0 && el.selectionEnd === 0) {
                e.preventDefault();
                p.onBackspaceAtStart();
              }
            }}
          />
        </div>
      </div>
      {!p.lyricsLocked && (
        <button type="button" class="le-del" onClick={p.onRemoveLine} aria-label="Delete line" title="Delete line">
          ×
        </button>
      )}
    </div>
  );
}
