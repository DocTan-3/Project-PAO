import { useRef, useState } from 'preact/hooks';

/**
 * A slider that only moves when its round handle is grabbed and dragged (or with the arrow keys). A tap on the bar, or a
 * finger that happens to land on it while scrolling the page, does nothing. Only the handle blocks page scrolling, and
 * only while it is held.
 */
export function SizeSlider({
  value,
  min,
  max,
  step,
  label,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  label: string;
  onChange: (n: number) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState(false);
  const drag = useRef(false); // read synchronously by the move events (state would lag behind them)
  const pct = ((value - min) / (max - min)) * 100;

  const fromX = (clientX: number) => {
    const r = track.current!.getBoundingClientRect();
    const raw = min + ((clientX - r.left) / r.width) * (max - min);
    const n = Math.round(raw / step) * step;
    return Math.min(max, Math.max(min, n));
  };

  return (
    <div class="size-slider" ref={track}>
      <div class="ss-bar" />
      <div class="ss-fill" style={{ width: `${pct}%` }} />
      <div
        class={`ss-handle${held ? ' held' : ''}`}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        style={{ left: `${pct}%` }}
        onPointerDown={(e) => {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          drag.current = true;
          setHeld(true);
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const n = fromX(e.clientX);
          if (n !== value) onChange(n);
        }}
        onPointerUp={() => {
          drag.current = false;
          setHeld(false);
        }}
        onPointerCancel={() => {
          drag.current = false;
          setHeld(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange(Math.max(min, value - step));
          else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange(Math.min(max, value + step));
          else return;
          e.preventDefault();
        }}
      />
    </div>
  );
}
