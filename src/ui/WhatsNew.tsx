export interface WhatsNewGroup {
  /** "Songs", "Line ups", or the version for an app update */
  title: string;
  count?: number;
  lines: string[];
}

/** "What's New": a card that slides up after an update, with a small section for each kind of change. */
export function WhatsNew({
  title,
  groups,
  viewLabel,
  onView,
  onClose,
}: {
  title: string;
  groups: WhatsNewGroup[];
  /** an extra button that goes to the new songs or line ups, e.g. "View songs" */
  viewLabel?: string;
  onView?: () => void;
  onClose: () => void;
}) {
  return (
    <div class="whatsnew-wrap" id="whatsnew" role="dialog" aria-modal="true" aria-label={title}>
      <div class="whatsnew-backdrop" onClick={onClose} />
      <div class="whatsnew-card">
        <h2>{title}</h2>
        {groups.map((g) => (
          <section class="wn-group" key={g.title}>
            <span class="wn-tag">{g.title}{g.count ? ` · ${g.count}` : ''}</span>
            <ul>
              {g.lines.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </section>
        ))}
        <div class="wn-buttons">
          {viewLabel && onView && (
            <button class="btn" id="whatsnew-view" onClick={onView}>{viewLabel}</button>
          )}
          <button class="btn primary" id="whatsnew-ok" onClick={onClose}>Got it</button>
        </div>
      </div>
    </div>
  );
}
