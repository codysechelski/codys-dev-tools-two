import { contextBridge, ipcRenderer } from 'electron';
import { CHECKS_FOR_UPDATES } from '../src/edition';

interface AppSettings {
  themeMode: 'light' | 'dark' | 'system';
  rememberToolInput: 'never' | 'session' | 'forever';
  defaultIndentStyle: '2-spaces' | '4-spaces' | 'tabs';
  defaultPreserveComments: boolean;
  defaultPreserveBlankLines: boolean;
  defaultCaseSensitive: boolean;
  defaultSortKeys: boolean;
  pinnedToolIds: string[];
  sidebarDensity: 'comfortable' | 'compact';
  automaticUpdateChecks: boolean;
}

interface UpdateNotice {
  version: string;
  // 'install': downloaded and ready — quitAndInstallUpdate() applies it.
  // 'manual': found but this copy can't auto-install (Mac app outside /Applications, portable Windows .zip) — send the user
  // to releasesUrl to download and reinstall by hand.
  action: 'install' | 'manual';
  releasesUrl: string;
}

contextBridge.exposeInMainWorld('codyDevTools', {
  platform: process.platform,
  isElectron: true,
  loadTextFile: () => ipcRenderer.invoke('load-text-file'),
  saveTextFile: (defaultFilename: string, content: string) => ipcRenderer.invoke('save-text-file', defaultFilename, content),
  onSetTheme: (callback: (mode: 'light' | 'dark' | 'system') => void) => {
    ipcRenderer.on('set-theme', (_event, mode: 'light' | 'dark' | 'system') => callback(mode));
  },
  notifyThemeChanged: (mode: 'light' | 'dark' | 'system') => {
    ipcRenderer.send('theme-mode-changed', mode);
  },
  onNavigateHome: (callback: () => void) => {
    ipcRenderer.on('navigate-home', () => callback());
  },
  onNavigateSettings: (callback: () => void) => {
    ipcRenderer.on('navigate-settings', () => callback());
  },
  loadSettings: () => ipcRenderer.invoke('load-settings'),
  saveSettings: (settings: AppSettings) => ipcRenderer.invoke('save-settings', settings),
  chooseSettingsDirectory: () => ipcRenderer.invoke('choose-settings-directory'),
  resetSettingsDirectory: () => ipcRenderer.invoke('reset-settings-directory'),
  loadToolState: () => ipcRenderer.invoke('load-tool-state'),
  saveToolState: (state: Record<string, Record<string, unknown>>) => ipcRenderer.invoke('save-tool-state', state),
  clearToolState: () => ipcRenderer.invoke('clear-tool-state'),
  triggerMenuAction: (id: string) => {
    ipcRenderer.send('trigger-menu-action', id);
  },
  // The enterprise edition and store builds have no updater (see src/edition.ts).
  ...(CHECKS_FOR_UPDATES
    ? {
        onUpdateNotice: (callback: (notice: UpdateNotice) => void) => {
          ipcRenderer.on('update-notice', (_event, notice: UpdateNotice) => callback(notice));
        },
        quitAndInstallUpdate: () => {
          ipcRenderer.send('quit-and-install-update');
        },
      }
    : {}),
});
