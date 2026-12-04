import { App } from '@capacitor/app';
import { Capacitor, registerPlugin } from '@capacitor/core';

export type BackAction = 'close-overlay' | 'to-songs' | 'history-back' | 'exit';

/**
 * What the Android back button should do: close whatever panel is open first, step back through
 * screens, and leave the app only from the songs home screen.
 */
export function backAction(hash: string, overlayOpen: boolean, historyLength: number): BackAction {
  if (overlayOpen) return 'close-overlay';
  if (hash === '' || hash === '#') return 'exit';
  if (hash === '#lineups' || hash === '#calendar' || hash === '#favorites' || hash === '#chords' || hash === '#settings' || hash === '#share') return 'to-songs';
  return historyLength > 1 ? 'history-back' : 'to-songs';
}

const OVERLAYS = '.drawer-wrap.open, .sheet-backdrop, .picker, .ctb-wrap';

/** Android only: paints the area behind the status and navigation bars (see BarColorPlugin.java). */
const BarColor = registerPlugin<{ set(options: { color: string }): Promise<void> }>('BarColor');

/**
 * The bars take the app's own background colour, so they always match the app. The same call makes the icons and the
 * clock dark on a light colour and light on a dark one (decided in Android from the colour), so they are readable
 * even when the phone itself is in dark mode.
 */
function syncBarColor(): void {
  const color = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  if (color) BarColor.set({ color }).catch(() => undefined);
}

/** Hook the app up to Android: the back button and the system bar colours. Does nothing in a browser. */
export function initNative(): void {
  if (!Capacitor.isNativePlatform()) return;

  void App.addListener('backButton', () => {
    const action = backAction(location.hash, !!document.querySelector(OVERLAYS), history.length);
    if (action === 'close-overlay') dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    else if (action === 'history-back') history.back();
    else if (action === 'to-songs') location.replace('#');
    else void App.exitApp();
  });

  syncBarColor();
  new MutationObserver(syncBarColor).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tone', 'data-palette', 'data-mode'] });
}
