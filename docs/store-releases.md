# Store Releases

Cody's Dev Tools can ship to the **Mac App Store** and the **Microsoft Store** alongside the GitHub Release installers. Store packages are separate builds of the consumer edition, made with their own electron-builder configs (`electron-builder.mas.cjs`, `electron-builder.msstore.cjs`), which extend the base `build` block in `package.json`.

Store builds aren't produced automatically. Build one from a release tag when you're ready to submit that version: the Mac App Store package locally, the Microsoft Store package with the manual **Store Builds** workflow (`.github/workflows/store-builds.yml`), which takes the tag as its only input.

| Store           | Command                                    | Output                                                            | Where it builds                  |
| --------------- | ------------------------------------------ | ----------------------------------------------------------------- | -------------------------------- |
| Mac App Store (bundle only, checked) | `npm run build:mas`  | `out/` | Any Mac |
| Mac App Store   | `npm run dist:mas`                         | `release/mas/mas-universal/codys-dev-tools-mas-<version>-universal.pkg` | A Mac with the signing identities |
| Mac App Store (test) | `npm run dist:mas-dev`                | `release/mas/mas-dev-arm64/Cody’s Dev Tools.app`                  | Same                             |
| Microsoft Store | **Actions → Store Builds** (or `npm run dist:msstore` on Windows) | `codys-dev-tools-msstore-<version>-{x64,arm64}.appx`, as the run's `microsoft-store-<tag>` artifact (kept 3 days) | GitHub's Windows runner (2x minutes, manual only) |

## What's different in store builds

The store `dist:*` scripts build with `electron-vite build --mode mas` or `--mode msstore`, which bakes the distribution into the app (`APP_DISTRIBUTION` in `src/edition.ts`). Gate store differences on the flags there, never on runtime detection:

- **No update checks** (`CHECKS_FOR_UPDATES`): the stores deliver updates, so there's no Check for Updates menu item, no background check, and no Updates section in Settings. The configs set `publish: null`, so no `latest*.yml` manifest is ever produced.
- **Donation link** (`SHOWS_DONATION_LINK`): hidden in the Mac App Store build, since Apple wants tips to the developer to go through In-App Purchase, and an In-App Purchase tip jar isn't worth the extra review surface for this app. The Microsoft Store build keeps it (Microsoft lets non-game apps take payments their own way).
- **Rating** (`ASKS_FOR_RATING`): the Microsoft Store build only. **Help → Rate in the Microsoft Store…** opens the store's review page, and a corner notice (`RatingNote.vue`) asks at launch once someone has used tools on 5 different days, at least 7 days after the first (`src/rating.ts`). Rating or dismissing it ends it for good, as does ignoring it 3 times. The day count stays in the app's local storage; nothing is sent anywhere. Preview it with `npx electron-vite dev --mode msstore`, then run `localStorage.setItem('codys-dev-tools:rating', '{"firstUsedOn":"2020-01-01","daysUsed":5}')` in DevTools and reload.
- **Version** matches the GitHub Release the build was made from.

### Switched-off code must be compiled out, not hidden

Apple rejected the first Mac App Store submission under guideline 5.6 ("features intentionally hidden during review"). The bundle still contained `electron-updater`, the update UI, the Buy Me a Coffee link and the enterprise label, all switched off at runtime. So the store build now leaves that code out entirely:

- The flags in `src/edition.ts` are plain expressions on the build-time defines, so the bundler works them out and drops whatever they gate. A function call in between would stop that.
- Gate in `<script setup>`, not with a template `v-if` on the flag: Vue wraps template references in `unref()`, which the bundler can't resolve, so the gated markup and text would still ship. Put the text in a script constant that is `null` when the flag is off (`donationLink` in `HomePanel.vue`, `updatesSection` in `Settings.vue`), or pick the component in script (`updateBanner` in `App.vue`).
- Main-process updater code lives in `electron/updater.ts` and is only created when `CHECKS_FOR_UPDATES` is on. Builds without update checks also tell Rollup to drop unused external imports, so `electron-updater` isn't even imported (`electron.vite.config.ts`). The Mac App Store build is minified, which strips source comments that describe the other editions.
- `electron-builder.mas.cjs` packs no `node_modules` (the renderer bundles its dependencies and the main process imports only `electron` and Node built-ins), no web build (`dist/`), and an empty dependency list in the packed `package.json`.
- `scripts/check-store-build.mjs` fails `npm run build:mas` and the `dist:mas*` scripts if the output still mentions the updater, the donation link, the Microsoft Store rating request or the enterprise edition, or ships `node_modules/` or `dist/`. Run `npm run build:mas` after touching anything gated on these flags.

## Mac App Store

The app runs in the **App Sandbox** (`build/entitlements.mas.plist`):

| Entitlement | Why |
| --- | --- |
| `app-sandbox` | Required for the Mac App Store |
| `cs.allow-jit` | Electron's V8 JIT |
| `files.user-selected.read-write` | Load file / Save file in the text tools; choosing a custom settings folder |
| `files.bookmarks.app-scope` | Keeps access to the custom settings folder across launches (`accessSettingsDirBookmark` in `electron/main.ts`) |
| `application-groups` = `4PJJ6QZ34K.com.codysdevtools.app` | Electron's helper processes talk to the main app through it. Must match the team ID in the provisioning profile |

There's no `network.client`: the app makes no network requests of its own once update checks are off. External links (GitHub, Ko-fi) open in the default browser, which the sandbox allows. Add the entitlement only if a feature starts fetching anything.

The app's settings and tool state live in the sandbox container (`~/Library/Containers/com.codysdevtools.app/`), separate from a direct-download copy's.

**App name:** the `.app` is named `Cody’s Dev Tools` with a typographic apostrophe, because electron-builder refuses shell-special characters (including `'`) in Mac App Store app names. The App Store listing name is set separately in App Store Connect.

Requirements:

| Requirement | Status |
| --- | --- |
| Apple Distribution and 3rd Party Mac Developer Installer identities in the login keychain | Present (shared with the other Cody's Tools apps) |
| App ID `com.codysdevtools.app` registered on developer.apple.com | Done 2026-11-27 |
| Mac App Store Connect profile → `build/embedded.provisionprofile`; macOS App Development profile → `build/development.provisionprofile` (profiles aren't secret) | Done 2026-11-27 (`cdt mas appstore`, `cdt mas development`; also in pass under `certs/apple/profiles/cdt-mas-*`). Regenerate both when the Apple certificates are renewed (yearly) |
| App Store Connect app record, listing, privacy answers | To do |

Test a `mas-dev` build before every submission that touches files, dialogs, or settings: open and save a file, pick a custom settings folder, quit, relaunch, and confirm the custom folder is still used.

Upload the `.pkg` with Transporter.

**Listing:** the copy (name, subtitle, description, keywords, review notes) is in `store/app-store-listing.md`, and the screenshots in `store/screenshots/mac/`. `npm run store-screenshots` reshoots them from the real app at 2880 × 1800 (`scripts/capture-store-screenshots.mjs`: macOS only, needs ImageMagick; windows take focus while it runs, so don't type until it finishes). Reshoot after visible UI changes.

## Microsoft Store

| Requirement | Status |
| --- | --- |
| Reserve the name in Partner Center | Done 2026-11-27. Store ID `9NH4Z3MB3VFG` |
| Package identity in `electron-builder.msstore.cjs` | Done 2026-11-27: `CodysTools.CodysDevTools`, publisher `CN=1254F903-5472-495A-867A-91E6C78CA4A3` (shared by Cody's Tools apps), display name `Cody's Tools`. `MS_STORE_*` environment variables override them |
| Tile and logo images (`build/appx/`) | Done. Rendered from `build/icons/1024x1024.png` by `npm run store-assets` (needs ImageMagick); rerun after the icon changes |
| Code signing | Not needed: the Store signs the package on submission. `azureSignOptions` is removed in this config so the manifest keeps the Store publisher |

To test before submitting, register the package unpacked on Windows (no signing needed). Double-clicking the `.appx` won't work: App Installer only installs signed packages. Copy it to a local drive first (registering from a Parallels `\\Mac\Home` share can fail), turn on **Settings → System → For developers → Developer Mode**, then in PowerShell:

```powershell
Copy-Item .\codys-dev-tools-msstore-*-x64.appx cdt.zip
Expand-Archive cdt.zip cdt-store
# Package file names are URL-encoded (Cody%27s%20Dev%20Tools.exe); Expand-Archive leaves them that way.
Get-ChildItem cdt-store -Recurse | Where-Object Name -like '*%*' |
  Sort-Object { $_.FullName.Length } -Descending |
  Rename-Item -NewName { [uri]::UnescapeDataString($_.Name) }
Add-AppxPackage -Register .\cdt-store\AppxManifest.xml
```

Launch it from the Start menu entry, not the `.exe` in the folder. Check that settings persist across restarts (MSIX redirects AppData), that Load file, Save file, and a custom settings folder work, and that the Help menu has no Check for Updates. Remove it afterwards with Start → right-click → Uninstall.
