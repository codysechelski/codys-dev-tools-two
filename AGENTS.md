# Project Rules

## Product Direction

- This app is a developer tools application, not a marketing website.
- Display the app/tool version subtly in the sidebar footer and update it as notable functionality ships.
- The UI should feel like a native desktop app where practical, especially in Electron.
- The same Vue/TypeScript/Sass codebase should support web, macOS Electron, and Windows Electron builds.
- There are two desktop editions: consumer and Enterprise (managed IT deploys: `.msi`/`.pkg`, no update checks, no donation link). Gate edition differences on `IS_ENTERPRISE` from `src/edition.ts`, and keep the Enterprise build from publishing `latest*.yml` update manifests.
- The consumer edition also ships to the Mac App Store and Microsoft Store (`APP_DISTRIBUTION` = `mas`/`msstore` in `src/edition.ts`; no update checks). Gate update UI on `CHECKS_FOR_UPDATES` and the donation link on `SHOWS_DONATION_LINK` (hidden in the Mac App Store build), and the rating request on `ASKS_FOR_RATING` (Microsoft Store build only), rather than on `IS_ENTERPRISE` alone. Gate in script (a constant that is `null` when the flag is off), not with a template `v-if` on the flag, so store builds compile the code out instead of shipping it switched off: Apple rejects hidden, switched-off features (guideline 5.6). `npm run build:mas` checks this; see "Switched-off code must be compiled out" in `docs/store-releases.md`. The Mac App Store build is sandboxed: anything that touches files outside user-picked dialogs, or the network, needs an entitlement in `build/entitlements.mas.plist`. See `docs/store-releases.md`.
- The app should work offline. Do not add runtime dependencies on external CDNs, Google Fonts, or hosted assets.
- On macOS the app keeps running after its window closes, and App Review requires a menu item that reopens it (Window → Cody's Dev Tools, ⌘1). Main-process menu actions that talk to the renderer must go through `sendToMainWindow`/`showMainWindow` in `electron/main.ts` (helpers in `electron/mainWindow.ts`) so they reopen the window instead of silently doing nothing.

## Design System

- Shared design values belong in `src/styles/_tokens.scss`.
- Sizing, spacing, colors, border widths, radii, and similar primitives should be centralized as tokens.
- The dark theme should be nearly black with subtle purple and blue atmosphere.
- A light-mode `:hover`/`:focus-visible`/`--open`/`--active`/`--checked` state needs its own `.app-shell[data-theme='light']` (or `body[data-theme='light']` for Teleported content, e.g. modals) override whenever the base/dark rule sets a color — otherwise the dark theme's cyan accent leaks into light mode. This has been the single most common theming bug in this codebase; when touching an interactive state, check both themes.
- For a color that's read from a themed CSS custom property (`--app-text`, `--editor-background`, etc.), reference the variable rather than hardcoding its current light-mode value — those variables are already re-declared under both `.app-shell[data-theme='light']` and `body[data-theme='light']` so they resolve correctly in Teleported content too.
- Theme controls belong on the Settings page, accessible from the sidebar footer gear.
- Scrollbars should be styled for dark mode throughout the app and scrollable components.
- Fonts are vendored locally. Use Ubuntu for UI text and Ubuntu Mono for code/editor text.

## Tool Layout

- Tool pages should have a compact heading using the tool name.
- Tool pages should include normal body-copy instructions under the heading.
- Tool-specific options belong in a toolbar-like options area below the instructions.
- Hide the options area when a tool has no options.
- The tool body belongs below the options area.
- Keep secondary surfaces, such as Attributions, out of the main tools list unless they are active developer tools.
- Avoid repeated global chrome such as a generic eyebrow on each tool screen.

## Components

- Use reusable wrapper components for form controls such as text inputs, selects, radio buttons, checkboxes, and toggles.
- Use the shared `AppButton` component for buttons and extend its variants instead of creating one-off button styles.
- For a square, icon-only button (e.g. a toolbar regenerate/swap action), use `AppButton`'s `icon-only` prop rather than a tool-specific CSS class.
- For a toolbar action button that should match the toolbar's select/text-input styling rather than the default purple secondary look, use `AppButton`'s `field` variant (combine with `icon-only` for icon-only buttons, or use alone for a normal-width button like "Now").
- Use the shared `AppModal` component for modal dialogs.
- Use the shared `AppNotice` component for corner notices that don't block the app (update ready, rating request).
- Use the shared `AppCopyButton` component for any "copy to clipboard" action instead of wiring up `navigator.clipboard` and a copied-state ref by hand. It shows a success state (green, checkmark icon) briefly after copying, an error state if the copy fails, and animates its own width change. Pass `value` for a plain string copy, or a `copy` async callback for anything more custom (e.g. copying an image blob); pass `reset-key` to force it back to idle when unrelated state changes (e.g. switching to a different item in a list/modal).
- If behavior is needed for a form control, add it to the shared wrapper component rather than one-off native controls.
- Toolbar form controls should place labels above controls, align label rows horizontally, and use consistent control heights.
- For grouped searchable selects, use `AppSelect` option fields `group`, `leadingText`, `description`, and `keywords` rather than a one-off picker. Keep options ordered by the caller; see `docs/style-guide.md` for examples.
- Form-control hints or descriptive text should use the shared popover help pattern instead of inline helper text in toolbars.
- Do not add help popovers to every control by default; use them only when the control's purpose may be unclear.
- Floating UI that must escape scroll containers or paint above the sidebar (e.g. `HelpPopover`) should use the native Popover API top layer with viewport-relative positioning rather than raising `z-index`; the content stays in place in the DOM, so `.app-shell[data-theme='light']` overrides still apply.
- Use the shared `TextEditor` component for editor-like text areas.
- The shared `TextEditor` is built on CodeMirror. Prefer configuring that wrapper rather than implementing one-off editors.
- The text editor should support Tab indentation without moving focus.
- The text editor should show line numbers.
- The text editor should provide syntax highlighting where practical and a mini-toolbar that can grow over time.

## Dependencies And Licenses

- Keep runtime dependencies local and bundled.
- If an open-source package has attribution or notice requirements, add it to the Attributions tool/page in `src/tools/Attributions.vue`.
- Font Awesome Pro is available locally at `/Users/codysechelski/Developer/Projects/font-awesome-pro`; only vendor the icons needed by the app and do not add Font Awesome Pro to Attributions.

## Testing

- Code changes should include unit tests where appropriate.
- Add, remove, or update tests when behavior changes.
- Run tests and builds after implementation when feasible.

## Documentation

- After each prompt that changes code, check whether `README.md` or `AGENTS.md` should be updated.
