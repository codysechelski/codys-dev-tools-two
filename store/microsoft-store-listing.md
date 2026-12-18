# Microsoft Store listing

Copy for Partner Center → Cody's Dev Tools → submission → Store listings → English. The numbers in parentheses are Partner Center's character limits; everything here fits them as written.

## Product name

Cody's Dev Tools (reserved in Partner Center)

## Description (10,000)

Cody's Dev Tools puts the small utilities you reach for every day in one fast desktop app for Windows. Paste something in, get the answer, and move on. No browser tabs full of ad-covered websites, and nothing you paste ever leaves your PC.

FREE, WITH NOTHING LOCKED
Every tool is free and fully functional. There's no trial, no subscription, and no premium tier. The listing shows "In-app purchases" only because the app includes an optional tip to buy the developer a coffee, and the tip unlocks nothing.

FORMATTERS
• JSON: format, minify, validate, and sort keys
• SQL and Salesforce SOQL: expanded, compact, or minified, with keyword case options
• JavaScript, HTML, CSS, XML, Python, and Lua

CONVERTERS
• JSON ⇄ YAML and JSON ⇄ XML
• Number bases: binary, octal, decimal, hexadecimal, and any base from 2 to 36

ENCODERS AND DECODERS
• HTML entities, URLs, and Base64
• Images to Base64, with ready-to-paste CSS and HTML snippets

TEXT
• Regex Tester: build a pattern with token helpers and see every match highlighted and listed
• Diff Tool: compare two texts with changes highlighted side by side
• Line Sorter/Deduplicator, Text Analyzer, String Template Formatter, and Lorem Ipsum Generator

DATES AND TIMES
• Timestamp Converter for Unix epochs, ISO 8601, and other common formats
• Time Zone Converter with daylight-saving-aware day bars and business-hour indicators
• Cron Builder/Parser that explains a schedule and lists its next run times

AND MORE
• QR Code Generator for text, URLs, Wi-Fi, contacts, email, SMS, phone, and calendar events, saved as PNG or SVG
• UUID Generator, Markdown Table Generator, SVG Viewer, and Unicode Character Map

BUILT FOR DEVELOPERS
• Syntax-highlighted editors with line numbers and Tab indentation
• Load and save files right from the editors
• Light and dark themes, or follow your Windows color mode
• Search every tool from the sidebar and star your favorites
• Works completely offline

MADE FOR WINDOWS
• Native builds for both x64 and ARM64 PCs
• Updates automatically through the Microsoft Store

PRIVATE BY DESIGN
Cody's Dev Tools collects nothing. There's no account, no analytics, and no network access: everything you type or paste stays on your PC.

Source available on GitHub, ad-free, and free to use. Tips are optional and always appreciated.

## Short description (1,000)

Shown at the top of the listing on some devices.

Everyday developer utilities in one fast, offline app: format JSON, SQL, and code, test regular expressions, compare text, convert timestamps and time zones, encode Base64 and URLs, generate UUIDs and QR codes, and more. No account, no tracking, no ads. Nothing you paste leaves your PC.

## What's new in this version (1,500)

First release on the Microsoft Store. Cody's Dev Tools brings offline developer tools together in one app: formatters for JSON, SQL, and code, a Regex Tester, a side-by-side Diff Tool, a daylight-saving-aware Time Zone Converter, a Cron Builder, a QR Code Generator, and more. Store installs update automatically through the Microsoft Store.

## Product features (up to 20, 200 each)

1. Format, minify, and validate JSON, with optional key sorting
2. Format SQL and Salesforce SOQL with expanded, compact, or minified layouts
3. Beautify JavaScript, HTML, CSS, XML, Python, and Lua
4. Test regular expressions with every match highlighted and listed
5. Compare two texts side by side with changes highlighted
6. Convert between JSON, YAML, and XML
7. Encode and decode Base64, URLs, and HTML entities
8. Convert Unix timestamps, ISO 8601, and other date formats
9. Compare time zones with daylight-saving-aware day bars and business hours
10. Build and explain cron schedules, with the next run times listed
11. Generate QR codes for URLs, Wi-Fi, contacts, and events as PNG or SVG
12. Generate UUIDs, Markdown tables, and Lorem Ipsum text
13. Browse and search the Unicode character map
14. Syntax-highlighted editors with line numbers, plus load and save files
15. Light, dark, and system themes
16. Works completely offline: no account, no analytics, no ads

## Search terms (7 terms, 30 characters each, 21 words total)

1. json formatter
2. regex tester
3. sql formatter
4. diff tool
5. base64 encoder
6. timestamp converter
7. developer tools

The description is also searchable, so these cover the highest-traffic tools rather than every tool.

## Other fields

- **Voice title:** leave blank. It's an optional alternate name for voice search, only needed when the product name is hard to say or recognize.
- **Developed by:** Cody Sechelski
- **Copyright and trademark info:** © 2026 Cody Sechelski
- **Additional license terms:** leave blank, so Microsoft's Standard Application License Terms apply to the Store app. The PolyForm Noncommercial license in the repo covers the source code, not use of the app.
- **Privacy policy URL:** not asked for, because the Properties page says the app uses no personal information. If a field shows up anyway: https://codystools.online/privacy
- **Website:** https://devtools.codystools.online/
- **Support contact info:** https://github.com/codysechelski/codys-dev-tools-two/issues

## Images

- **Store logos and hero art:** `store/microsoft/`. Its README says which file goes in which slot.
- **Screenshots (desktop, at least 1366 × 768, up to 10):** `store/screenshots/windows/01-…` through `07-…` (2560 × 1440, taken on Windows; see `scripts/windows-store-screenshots/`)

## Restricted capabilities (Submission options)

The package declares one restricted capability, `runFullTrust`, which every desktop (Win32/Electron) app packaged as MSIX/appx needs. Partner Center asks why, under **Submission options → Restricted capabilities**:

> Cody's Dev Tools is an Electron desktop app packaged with the Desktop Bridge. runFullTrust is required for any desktop (Win32) app to run as a full-trust process. The app makes no network requests, collects no data, and only reads or writes files the user picks in the standard open and save dialogs.

## Packages

From the Store Builds workflow artifact (Actions → Store Builds), for example `microsoft-store-v0.47.1`: upload both `codys-dev-tools-msstore-<version>-x64.appx` and `codys-dev-tools-msstore-<version>-arm64.appx`.
