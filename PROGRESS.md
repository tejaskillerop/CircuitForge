# CircuitForge Progress

**Last Updated:** 2026-12-25
**Current Stage:** Stage 8 Complete + Production Release Readiness & Workspace Cleanup Complete (Deploying to GitHub Pages)

---

## Finished Today (2026-12-25)

### Stage 8 — 125-Part Datasheet Expansion & Searchable Favorites Shelf
- Added **125 new datasheet-backed components** across 6 waves (bringing the total registry to **169 parts**): MCUs & boards (`Raspberry Pi 4 / Zero 2 W / Pico W`, `ESP32-S3`, `ESP32-C3`, `ESP-01`, `Arduino Nano / Mega 2560 / Leonardo / Pro Mini / Nano Every`, `STM32 Blue Pill`, `Teensy 4.0`, `ATtiny85`, `ATmega328P`, `micro:bit v2`), passives/diodes/displays, switches/transistors/power modules, logic/driver/ADC/DAC/RTC ICs, 18 environment-slider sensors, actuators, wireless modules, and lab tools (`tests/stage8Expansion.test.ts`).
- Added a persisted **`★ Favorites`** toggle & filter chip in `src/components/shelf/PartsShelf.tsx`.

### Production Build, PWA, Web Worker, Lite Mode & Safety
- Configured GitHub Pages `base` + chunk splitting (`vite.config.ts`) and lazy-loaded heavy drawers (`CodeEditorDrawer`, `OscilloscopePanel`, `MentorChatDrawer`, `ResultReportModal`, `LandingGalleryModal`, `ProfileBadgesModal`) in `src/app/App.tsx`, trimming initial `index-*.js` from `5,454.73 kB` down to `~211 kB`.
- Added Web Worker MNA offloading (`src/workers/simWorker.ts`, `simWorkerClient.ts`), automatic + manual **Lite Mode**, 100-part/200-wire stress coverage (`tests/releaseReadiness.test.ts`), offline PWA assets (`public/sw.js`, `public/manifest.webmanifest`, `public/icon.svg`), React `ErrorBoundary`, Settings/Privacy/Feedback modal (`SettingsPrivacyModal.tsx`), 4-step `WelcomeTourModal.tsx` with ready first-visit example, and updated `README.md`.

### Workspace Cleanup
- Made **Parts Shelf** (`B`/`P`, auto-closes on drop or `Esc`, remembers search/category/favorites) and single **Info / Checker** drawer (`I`, badge count on button, opt-in auto-open on part select in Settings) floating `.glass-popover` overlays so the canvas expands to **`1190 × 594 px`** (`93%` width at `1280×800`) with zero layout jumps.
- Removed duplicate `Scope`, `Code`, `Serial`, and `Sparky` buttons from `BottomDock.tsx` (kept solely in `SpatialSideRail.tsx` + `Undo` in bottom dock), moved the **`+` Radial Quick Dial** into the left toolbar without the faint dotted SVG arc, and added full keyboard shortcuts (`tests/workspaceCleanup.test.ts`).

---

## Half Done
- None — Stage 8, release optimization, and workspace cleanup deliverables are code-complete and verified cleanly.

---

## Known Bugs / Minor Polish Notes
1. **Behavioral Models vs. Full Silicon:** Advanced boards/wireless/display ICs use simplified steady-state/behavioral pin models (disclosed in `pinoutNote`).
2. **Placeholder Repo Links:** `README.md` live demo link and `SettingsPrivacyModal.tsx` `FEEDBACK_ISSUE_URL` still use `<your-username>` / `OWNER` placeholders until finalized after Pages goes live.
3. **Node Test Warning:** Vitest logs a harmless Node `--localstorage-file` experimental warning during store initialization in tests.

---

## Exact Next Step
Review the closed/open workspace cleanup and live GitHub Pages deployment (`https://tejaskillerop.github.io/CircuitForge/`), replace the `OWNER`/`<your-username>` placeholders in `README.md` and `SettingsPrivacyModal.tsx`, and collect feedback from initial testers.
