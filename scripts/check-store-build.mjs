#!/usr/bin/env node
// Fails when the Mac App Store build still contains code it has switched off: the updater, the
// "Buy Me a Coffee" link, the Microsoft Store rating request, or the enterprise edition. Apple's review scans the bundle and rejects
// switched-off features as "hidden" (guideline 5.6), so `electron-vite build --mode mas` has to
// compile them out (see src/edition.ts).
//
//   node scripts/check-store-build.mjs out                             the electron-vite output
//   node scripts/check-store-build.mjs release/mas/mas-universal       every app.asar in a package
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import asar from '@electron/asar';

// Text only other builds should contain. Case-sensitive, so the Unicode character names in the
// character map (e.g. "ENTERPRISE") don't count.
const FORBIDDEN = [
  'electron-updater',
  'autoUpdater',
  'checkForUpdates',
  'Check for Updates',
  'Automatically check for updates',
  'update-notice',
  'quitAndInstallUpdate',
  'Buy Me a Coffee',
  'ko-fi.com',
  'Enterprise',
  'Microsoft Store',
  'ms-windows-store',
  'menu-rate-app',
  'codys-dev-tools:rating',
];
const pattern = new RegExp(FORBIDDEN.map((text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
const SCANNED = /\.(js|cjs|mjs|html|json)$/;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const problems = [];
function scan(label, text) {
  const hits = new Set(text.match(pattern));
  if (hits.size) problems.push(`${label}: ${[...hits].join(', ')}`);
}

const root = process.argv[2];
if (!root) {
  console.error('Usage: node scripts/check-store-build.mjs <out | release/mas/…>');
  process.exit(2);
}
const archives = walk(root).filter((path) => path.endsWith('app.asar'));
if (archives.length) {
  for (const archive of archives) {
    for (const entry of asar.listPackage(archive)) {
      const file = entry.replace(/^[/\\]/, '');
      if (file.startsWith('node_modules') || file.startsWith('dist')) {
        problems.push(`${archive}: ships ${file.split(/[/\\]/)[0]}/ (${file})`);
        break;
      }
      if (!SCANNED.test(file)) continue;
      try {
        scan(`${archive}:${file}`, asar.extractFile(archive, file).toString('utf8'));
      } catch {
        // A directory entry.
      }
    }
  }
} else {
  for (const path of walk(root).filter((p) => SCANNED.test(p))) {
    scan(relative(process.cwd(), path), readFileSync(path, 'utf8'));
  }
}

if (problems.length) {
  console.error(`The Mac App Store build contains code it doesn't use:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`Store build check passed (${archives.length ? archives.join(', ') : root}).`);
