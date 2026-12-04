import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { Logo } from './logo';

/** The first-time guide: little bubbles that point at the real buttons, one at a time. */
interface Step {
  /** the button to point at (the first selector that exists is used) */
  target: string;
  title: string;
  body: string;
}

const STEPS: Step[] = [
  { target: '#update-btn, #publish-btn', title: 'Tap Update', body: 'to get the newest songs and line ups from the team.' },
  { target: '#song-search', title: 'Search', body: 'by title, by artist, or by a line from the lyrics when you forgot the title.' },
  { target: '.song-card', title: 'Open a song', body: 'to see the words and chords. Change the key and scroll hands-free.' },
  { target: '#cat-toggle', title: 'Filter', body: 'your songs by Praise, Worship or Welcome.' },
  { target: '.menu-btn', title: 'The menu', body: 'has Line Ups, Calendar, Favorites, Chords and Settings.' },
];

const KEY = 'pao:guide-seen';
const seen = (): boolean => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return true;
  }
};
const mark = (): void => {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    /* ignore */
  }
};

/** Start the guide again from Settings. */
export function showGuideAgain(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  location.hash = '';
  setTimeout(() => dispatchEvent(new Event('pao:show-guide')), 450);
}

export function Guide() {
  const automated = typeof navigator !== 'undefined' && navigator.webdriver === true;
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [at, setAt] = useState(0);
  // a friendly welcome first, then the bubbles on the real buttons
  const [phase, setPhase] = useState<'welcome' | 'tips'>('welcome');
  const [rect, setRect] = useState<DOMRect | null>(null);

  // open it the first time (after the opening verse), or when asked from Settings
  useEffect(() => {
    const begin = () => {
      const home = location.hash === '' || location.hash === '#';
      if (!home) return;
      const usable = STEPS.filter((s) => document.querySelector(s.target));
      if (usable.length > 0) {
        setAt(0);
        setPhase('welcome');
        setSteps(usable);
      }
    };
    const first = !automated && !seen() ? setTimeout(begin, 3600) : undefined;
    const again = () => begin();
    addEventListener('pao:show-guide', again);
    return () => {
      if (first) clearTimeout(first);
      removeEventListener('pao:show-guide', again);
    };
  }, [automated]);

  const step = phase === 'tips' ? steps?.[at] : undefined;
  const measure = () => {
    const el = step ? (document.querySelector(step.target) as HTMLElement | null) : null;
    setRect(el ? el.getBoundingClientRect() : null);
  };
  useLayoutEffect(() => {
    if (!step) return;
    const el = document.querySelector(step.target) as HTMLElement | null;
    el?.scrollIntoView({ block: 'center', behavior: 'auto' });
    measure();
    addEventListener('resize', measure);
    addEventListener('scroll', measure, { passive: true });
    return () => {
      removeEventListener('resize', measure);
      removeEventListener('scroll', measure);
    };
  }, [step]);

  const done = () => {
    mark();
    setSteps(null);
  };
  const next = () => (steps && at + 1 < steps.length ? setAt(at + 1) : done());
  useEffect(() => {
    if (!steps) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && done();
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [steps]);

  if (steps && phase === 'welcome') {
    return (
      <div class="guide guide-welcome" id="guide-welcome" role="dialog" aria-label="Welcome">
        <div class="guide-card">
          <span class="guide-mark"><Logo size={64} /></span>
          <h2>Welcome to BPCG - PAW</h2>
          <p>Your songs, chords and line ups in one place. Let us show you around, it takes 30 seconds.</p>
          <button class="btn primary" id="guide-start" onClick={() => setPhase('tips')}>Show me around</button>
          <button class="btn ghost" id="guide-later" onClick={done}>Maybe later</button>
        </div>
      </div>
    );
  }
  if (!steps || !step || !rect) return null;
  const below = rect.top < innerHeight / 2;
  const pad = 6;
  return (
    <div class="guide" id="guide" role="dialog" aria-label="Quick guide" onClick={next}>
      <div class="guide-hole" style={{ top: `${rect.top - pad}px`, left: `${rect.left - pad}px`, width: `${rect.width + pad * 2}px`, height: `${rect.height + pad * 2}px` }} />
      <div class="guide-bubble" style={below ? { top: `${rect.bottom + pad + 10}px` } : { bottom: `${innerHeight - rect.top + pad + 10}px` }}>
        <b>{step.title}</b>
        <span>{step.body}</span>
        <small>{at + 1} of {steps.length} · tap to continue</small>
      </div>
      <button class="guide-skip" id="guide-skip" onClick={(e) => { e.stopPropagation(); done(); }}>Skip</button>
    </div>
  );
}
