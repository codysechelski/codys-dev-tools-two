import { describe, expect, it, vi } from 'vitest';
import { revealMainWindow, whenWindowLoaded, type RevealableWindow } from './mainWindow';

function fakeWindow({ destroyed = false, minimized = false, loading = false } = {}) {
  let loadListener: (() => void) | null = null;
  return {
    isDestroyed: () => destroyed,
    isMinimized: () => minimized,
    restore: vi.fn(),
    show: vi.fn(),
    focus: vi.fn(),
    webContents: {
      isLoading: () => loading,
      once: vi.fn((_event: 'did-finish-load', listener: () => void) => {
        loadListener = listener;
      }),
    },
    finishLoading: () => loadListener?.(),
  } satisfies RevealableWindow & { finishLoading: () => void };
}

describe('revealMainWindow', () => {
  it('creates a window when the main window was closed', () => {
    const created = fakeWindow();
    const create = vi.fn(() => created);
    expect(revealMainWindow(null, create)).toBe(created);
    expect(create).toHaveBeenCalledOnce();
  });

  it('creates a window when the old one is destroyed', () => {
    const created = fakeWindow();
    expect(revealMainWindow(fakeWindow({ destroyed: true }), () => created)).toBe(created);
  });

  it('shows and focuses an existing window instead of creating another', () => {
    const existing = fakeWindow();
    const create = vi.fn(() => fakeWindow());
    expect(revealMainWindow(existing, create)).toBe(existing);
    expect(create).not.toHaveBeenCalled();
    expect(existing.show).toHaveBeenCalled();
    expect(existing.focus).toHaveBeenCalled();
    expect(existing.restore).not.toHaveBeenCalled();
  });

  it('restores a minimized window', () => {
    const existing = fakeWindow({ minimized: true });
    revealMainWindow(existing, () => fakeWindow());
    expect(existing.restore).toHaveBeenCalled();
  });
});

describe('whenWindowLoaded', () => {
  it('runs right away when the page has already loaded', () => {
    const action = vi.fn();
    whenWindowLoaded(fakeWindow(), action);
    expect(action).toHaveBeenCalledOnce();
  });

  it('waits for the page to finish loading', () => {
    const window = fakeWindow({ loading: true });
    const action = vi.fn();
    whenWindowLoaded(window, action);
    expect(action).not.toHaveBeenCalled();
    window.finishLoading();
    expect(action).toHaveBeenCalledOnce();
  });
});
