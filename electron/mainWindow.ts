// macOS keeps the app running after its only window closes, so every way back into the app
// (Window menu item, About/Settings, Dock click) must bring the main window back — focusing it
// if it still exists, creating a fresh one if it was closed. App Review (guideline 4) rejects a
// Mac app whose closed main window can't be reopened from a menu.

export interface RevealableWindow {
  isDestroyed(): boolean;
  isMinimized(): boolean;
  restore(): void;
  show(): void;
  focus(): void;
  webContents: {
    isLoading(): boolean;
    once(event: 'did-finish-load', listener: () => void): unknown;
  };
}

/** Focuses the existing main window, or creates one if there is none, and returns it. */
export function revealMainWindow<W extends RevealableWindow>(existing: W | null, create: () => W): W {
  if (!existing || existing.isDestroyed()) return create();
  if (existing.isMinimized()) existing.restore();
  existing.show();
  existing.focus();
  return existing;
}

/** Runs `action` once the window's page has loaded, so IPC sent to a just-created window isn't lost. */
export function whenWindowLoaded(window: RevealableWindow, action: () => void): void {
  if (window.webContents.isLoading()) window.webContents.once('did-finish-load', action);
  else action();
}
