# CircuitForge Progress

**Last Updated:** 2026-12-27
**Current Stage:** Sparky Character Redesign & Level-2 Component Expansion Complete (371 Total Registered Parts, 228 Research Notes, 3D Sparky Mascot + 18-Face Visor Library)

---

## Finished Today (2026-12-27)

### 1. Sparky Character Redesign (Reference Picture 1 & Picture 2)
- **Procedural 3D Robot (`src/components/sparky/Sparky3DCanvas.tsx`):** Replaced the old capsule robot with the matte charcoal-gray squircle helmet (`#2d3138`), thin lighter gray inner bezel rim (`#6b727d`), glossy piano-black visor screen (`CanvasTexture` with normalized UVs and subtle `#fde047` point-light bounce), side headphone ear-cups, two tiny angled top antenna nubs, chunky dark torso, and stubby arms & legs.
- **2D Lite Fallback (`src/components/sparky/Sparky2DLite.tsx`):** Rebuilt the flat 2D vector SVG fallback in the exact same Picture 1 silhouette & proportions (`Auto` FPS-drop watchdog and manual `2D Lite` mode).
- **Glowing Yellow Screen Expression Library (`src/components/sparky/sparkyFaces.tsx`):** Added 18 minimalist glowing yellow line-art faces across both 3D `CanvasTexture` and 2D SVG (`happy`, `big_smile`, `wink`, `sleepy`, `bored`, `doubtful`, `sad`, `angry`, `surprised`, `in_love`, `tongue_out`, `worried`, `dizzy`, `celebrate` crown, `low_battery`, `thinking`, `talking`, `fanning`).
- **Poses, Blink Transitions & Reactions (`src/components/sparky/SparkyCharacterLayer.tsx`, `src/state/useSparkyLiveStore.ts`):**
  - Added smooth `~150ms` blink transitions when changing faces, autonomous idle blinking, cursor proximity gaze/head tracking (`< 320px`), reduced-motion static rendering, `document.hidden` frame pausing, and gentle corner edge patrol walks.
  - Wired app triggers: happy jump on first clean working circuit, `worried` pointing on Checker errors (with ask-first single-undo fix), `fanning` near hot/burned parts, `celebrating` crown on Sparky Builder completion and badge unlocks, `doubtful` while chat/builder are thinking, `low_battery` on Sparky Cloud daily quota exhaustion, and `sleeping` after `45s` idle.
- **Controls & Showcase (`src/components/sparky/SparkyControlMenu.tsx`, `src/components/sparky/SparkyShowcaseSheet.tsx`):** Added explicit single-line `Shown`/`Hidden` and `Sound On`/`Sound Off` toggles, bounded menu scroll height (`max-h-[calc(100vh-6rem)]`), and lazy showcase routes (`?sparkyShowcase=1|extra|faces|lite`) for visual inspection.

### 2. Earlier Completed Baseline Included in This Commit
- **Level-2 Component Expansion (`+178` researched parts -> `371` total parts, `228` `.md` notes in `docs/parts-research/`)**: Full researched boards/MCUs, sensors with sliders, displays, drivers, power/BMS, actuators, wireless/comm modules, passives/discretes, and lab tools with `Full`/`Simplified`/`Visual` quality tags, Favorites, Recents, and Inspector datasheet notes.
- **Sparky Voice, Sparky Builder & Sparky Live Call:** Web Speech API TTS/STT controls, quiet modes, agentic plan-approve-build-verify flow, mini-games, and Three.js/2D Lite HUD.

---

## Half Done
- None.

---

## Known Bugs / Technical Notes
1. **Zustand v5 + SSR Vitest Behavior:** In Node `react-dom/server` tests (`renderToStaticMarkup`), Zustand's `useSyncExternalStore` reads `getInitialState()`, so live store mutations for React overlays are verified via direct store + prop-driven component tests in `tests/sparkyLive.test.ts` alongside live headless Chromium checks (`0` console errors, `0` uncaught page errors).
2. **Simplified Component Models:** High-complexity digital buses/MCUs are tagged `Simplified` (mechanical helpers tagged `Visual`); `triac-dimmer`, `zmpt101b-ac`, and `pzem004t-meter` strictly enforce low-voltage (`<=24V`) educational lab safety diagnostics.

---

## Exact Next Step
1. Review the committed changes and test Sparky poses (`?sparkyShowcase=1` and normal canvas) locally if desired.
2. Push to GitHub by hand (`git push origin main`) and confirm the GitHub Actions Pages deployment passes cleanly.
