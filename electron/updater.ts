import { app, dialog, ipcMain, type BrowserWindow } from 'electron';
// electron-updater is CommonJS; Node's ESM loader can't always synthesize its named exports
// when the package is left external (see electron.vite.config.ts's externalizeDepsPlugin), so
// this packaged main process only sees a default export at runtime. Destructure from that
// instead of `import { autoUpdater } from 'electron-updater'`, which throws once packaged
// even though it type-checks and works fine under electron-vite's dev transform.
import electronUpdaterPkg from 'electron-updater';
import { supportsAutoInstall } from './installKind';

// Only directly distributed consumer builds create the updater (CHECKS_FOR_UPDATES in
// src/edition.ts); the enterprise edition and store builds leave this module out entirely.
export function createUpdater({ getWindow, releasesUrl }: { getWindow: () => BrowserWindow | null; releasesUrl: string }) {
  const { autoUpdater } = electronUpdaterPkg;

  // Copies of the app that can't install updates in place get a lighter "a new version exists"
  // notice that sends the user to the Releases page to download and reinstall by hand instead:
  // - macOS copies outside /Applications: Squirrel.Mac can't replace a bundle on the read-only .dmg
  //   or an App Translocated one (see installKind.ts).
  // - Windows portable .zip copies: electron-updater only knows how to update via the NSIS
  //   installer, which would install a second copy of the app instead (see installKind.ts).
  // NSIS Windows installs and Linux keep the full automatic download-and-install flow.
  const canAutoInstallUpdates = supportsAutoInstall({
    platform: process.platform,
    execPath: process.execPath,
    productName: app.name,
    inApplicationsFolder: process.platform === 'darwin' && app.isInApplicationsFolder(),
  });
  autoUpdater.autoDownload = canAutoInstallUpdates;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('update-available', (info) => {
    if (canAutoInstallUpdates) return; // auto-installable copies wait for "update-downloaded" below instead

    getWindow()?.webContents.send('update-notice', { version: info.version, action: 'manual', releasesUrl });
  });

  autoUpdater.on('update-downloaded', (info) => {
    getWindow()?.webContents.send('update-notice', { version: info.version, action: 'install', releasesUrl });
  });

  autoUpdater.on('error', (error) => {
    // Background checks fail silently (no network, rate-limited, unsupported platform, etc.) —
    // only the user-initiated "Check for Updates..." menu action surfaces a dialog.
    console.error('Auto-update error:', error);
  });

  ipcMain.on('quit-and-install-update', () => {
    autoUpdater.quitAndInstall();
  });

  function checkInBackground(): void {
    if (!app.isPackaged) return;

    autoUpdater.checkForUpdates().catch((error: unknown) => {
      console.error('Failed to check for updates:', error);
    });
  }

  async function checkFromMenu(): Promise<void> {
    if (!app.isPackaged) {
      await dialog.showMessageBox({ type: 'info', message: 'Updates are not available in development builds.' });
      return;
    }

    try {
      const result = await autoUpdater.checkForUpdates();
      const latestVersion = result?.updateInfo.version;
      if (!latestVersion || latestVersion === app.getVersion()) {
        await dialog.showMessageBox({
          type: 'info',
          message: "You're up to date",
          detail: `${app.name} ${app.getVersion()} is the latest version.`,
        });
      }
      // If a newer version *was* found, autoUpdater's own "update-downloaded" event (wired above)
      // notifies the renderer once it finishes downloading — same as a background check.
    } catch (error) {
      await dialog.showMessageBox({
        type: 'error',
        message: 'Unable to check for updates',
        detail: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return { checkInBackground, checkFromMenu };
}
