/** "What's New": a card that slides up from the bottom after an update. Tap Got it (or outside the card) to close it. */
export function WhatsNew({ title, lines, onClose }: { title: string; lines: string[]; onClose: () => void }) {
  return (
    <div class="whatsnew-wrap" id="whatsnew" role="dialog" aria-modal="true" aria-label={title}>
      <div class="whatsnew-backdrop" onClick={onClose} />
      <div class="whatsnew-card">
        <h2>{title}</h2>
        <ul>
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <button class="btn primary" id="whatsnew-ok" onClick={onClose}>Got it</button>
      </div>
    </div>
  );
}
