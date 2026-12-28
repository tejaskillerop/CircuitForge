# CircuitForge Progress

**Last Updated:** 2026-12-28
**Current Stage:** Level Two Upgrade Part One — All 6 Waves Complete & Verified (Ready for Review, Not Pushed)

---

## Finished Today (2026-12-28)

### Wave 1 — Performance Profiling & Smooth 60fps Engine
- **Viewport Culling & Cached Rendering (`src/utils/viewportCulling.ts`, `src/components/canvas/MemoizedCanvasItems.tsx`):** Culled off-screen parts & wires (`100 parts + 200 wires`), memoized static 400/830-hole breadboard SVG bodies (`MemoizedBreadboardBody`) with `O(active)` pin overlays, and suppressed expensive glow/SMIL animations in Lite mode or dense circuits.
- **Web Worker Simulation & Adaptive Throttling (`src/workers/simWorker.ts`, `src/workers/simWorkerClient.ts`, `src/state/useSimulationStore.ts`):** Offloaded both MNA DC solving and Smart Checker diagnostics to a background Web Worker, throttled `avr8js` ticks to ~30 Hz with CPU-budget yielding, and skipped unnecessary pan/zoom recomputes in `mentorHook.ts`.
- **Sooner Auto-Lite, Explicit Performance Setting & Mobile Guidance (`src/state/useUiStore.ts`, `src/app/App.tsx`, `src/components/safety/SettingsPrivacyModal.tsx`):** Lowered Auto->Lite trigger (`<44 fps` x2 windows or `<28 fps` x1), added `Performance` tier (`Auto`, `High`, `Lite`), and added dismissible phone/small-screen laptop recommendation banner auto-starting in Lite mode (`<768px`).

### Wave 2 — Wiring Polish & Routing
- **Easier Wire Selection, Grabbing & Drag-to-Wire (`CircuitCanvas.tsx`, `MemoizedCanvasItems.tsx`, `useCircuitStore.ts`):** Added drag-from-pin wire initiation, widened wire hit target (`22px`), added draggable orange bend handles (`routeOffset`), and Shift+Drag box selection with floating multi-wire bulk recolor & delete bar.
- **Smooth Routing, Bridge Hops & Layout Checker (`src/utils/wireRouter.ts`, `src/checker/globalRules.ts`, `src/mentor/fixActions.ts`):** Added curved obstacle deflection around parts, upgraded bridge hops (`hopR = 6.5`) across both orthogonal & 45° routing, and added visible `global_messy_wiring` diagnostic with one-click `Fix wiring` (`computeTidyLayout`) that preserves all connections.

### Wave 3 — Security Audit & Hardening (`SECURITY-AUDIT.md`)
- **Import / Share Sanitization (`src/utils/security.ts`, `src/state/storage.ts`, `src/state/shareUrl.ts`):** Added `stripPrototypeKeys()`, byte/part/wire/code size caps (`512 KB` import / `600` parts / `1500` wires), strict hex color validation for SVG wire strokes, coordinate clamping, and angle-bracket/control-char stripping on names and labels.
- **Prompt Injection Framing & Worker Gates (`src/mentor/aiProvider.ts`, `sparky-proxy/src/index.ts`):** Framed circuit telemetry inside `<untrusted_circuit_data>` tags with override-token filtering.
- **Production CSP (`vite.config.ts`):** Injected strict `<meta http-equiv="Content-Security-Policy">` (`script-src 'self'`, `worker-src 'self' blob:`, `object-src 'none'`, `base-uri 'self'`) into production `dist/index.html`.
- **Full Audit Report:** Documented secrets scan, XSS checks, `avr8js` compilation sandbox, Worker controls, `localStorage` key inventory, and `npm audit` findings in `SECURITY-AUDIT.md`.

### Wave 4 — Fast Welcome / Landing Page
- **Landing Experience (`src/components/landing/LandingPage.tsx`, `src/app/App.tsx`, `src/components/layout/TopNavPill.tsx`, `src/state/useUiStore.ts`):** Built a light (`11.56 kB` split chunk) welcome page with animated SVG Ohm's Law demo, Sparky mascot (`Sparky2DLite`), feature summary, big `Start Building` CTA, 5 one-click starter builds, GitHub repository link, privacy notice, returning-user skip (`circuitforge_landing_skip_v1`), and a top-bar `Home` button to reopen it anytime.

### Wave 5 — Live Sensor Environment Sliders & Real World Mode
- **Live Sliders (`src/components/inspector/RightInspector.tsx`):** Added real-time `<input type="range">` sliders across bounded sensor & component properties (`recordHistory = false` while dragging live) covering temperature, humidity, light, distance, pressure, gas, sound, soil moisture, motion, and current.
- **Real World Mode (`src/utils/sensorRealWorld.ts`, `src/engine/mnaSolver.ts`, `src/components/safety/SettingsPrivacyModal.tsx`):** Added optional **Real world mode** injecting bounded datasheet noise and thermal/baseline drift into live simulation runs cleanly without altering ideal mode calculations.

### Wave 6 — Virtual Multimeter & 2-Channel Oscilloscope
- **Node Probing & Equivalent Resistance (`src/utils/probeMeasurements.ts`, `src/components/canvas/CircuitCanvas.tsx`):** Added canvas pin/hole probe picking (`Pick` buttons + dropdown selectors + canvas `V+`/`COM`/`CH1`/`CH2` badges) plus nodal conductance Thevenin/ohmmeter solver (`V`, `mA/A`, `Ω`).
- **Virtual Multimeter & Upgraded Scope (`src/components/telemetry/MultimeterPanel.tsx`, `src/components/telemetry/OscilloscopePanel.tsx`, `src/components/layout/SpatialSideRail.tsx`):** Added dot-matrix Virtual Multimeter (`V`, `Current`, `Ω`, Hold) and upgraded Oscilloscope to dual independent node channels (`CH1` Orange, `CH2` Teal) with adjustable timebase (`5–100 ms/div`) and voltage scale (`0.5–5 V/div`).

---

## Half Done
- None (ready for user review; intentionally **not** pushed to GitHub).

---

## Verification Snapshot (Latest Run: `task-4877`)
- `npm run typecheck` (`tsc --noEmit`): **0 errors**
- `npx vitest run`: **23 test files passed (23), 136 tests passed (136), 0 failed**
  - New Wave test suites added: `tests/performanceOptimization.test.ts` (3), `tests/securityAudit.test.ts` (3), `tests/landingPage.test.ts` (3), `tests/sensorsLive.test.ts` (2), `tests/instruments.test.ts` (3), plus Wave 2 addition in `tests/wiringAndTidy.test.ts`.
- `npm run build` (`tsc -b && vite build`): **Built cleanly** with production CSP emitted in `dist/index.html`.
- Benchmark (4x CPU throttle in headless Chromium): `biggest_example` **5.1 -> 60.1 FPS**; `100p_200w` Auto-Lite `<0.4 -> 34.5 FPS`.

---

## Exact Next Step
1. User reviews Waves 1–6 report and visual screenshots.
2. Push to GitHub when approved (`git push origin main`).
