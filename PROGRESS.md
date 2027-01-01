# CircuitForge Progress

**Last Updated:** 2027-01-02
**Current Stage:** 3D Circuit Preview — Wave 2 Complete & Verified (Local Commit Only, Not Pushed)

---

## 3D Preview Progress

### Wave 1 — Foundation (Pre-existing in `7030600` / `b66ac98`, Verified Intact)
- Added `2D | 3D` toggle pill in `TopNavPill.tsx` (`viewMode` in `useUiStore.ts`).
- Lazy-loaded `Circuit3DViewer` (`Circuit3DViewer-BHTsKDbb.js`, `48.54 kB` / `16.01 kB` gzip) only when 3D view opens.
- Single shared circuit state (`useCircuitStore` & `useSimulationStore`), soft cutting-mat scene, mouse/touch `OrbitControls`, `Reset` / `Top` / `Front` / `Side` presets, friendly `No-WebGL` fallback, and proportional part/pin placement.

### Wave 2 — Wires and Breadboards (Completed 2027-01-02)
- **Half (400-pt) & Full (830-pt) 3D Breadboards (`src/viewer3d/models3d.ts`):** High-resolution ABS deck texture with chamfered metallic-lined square sockets, recessed center DIP channel with inner shadow/highlight, rail divider grooves, red `+` / blue `−` stripes & polarity markers (honoring `splitRails` center break on 830-pt full boards), row letters (`a–e`, `f–j`), column numbers (`1, 5, 10... 30/63`), yellow peel-off adhesive backing, and molded dovetail interlock tabs (`Std 3D`). Replaced oversized circular selection/error rings on breadboards with tight rectangular perimeter frames.
- **Realistic 3D Jumper Wires & Color-by-Meaning (`src/components/viewer3d/Circuit3DViewer.tsx`):** Upgraded jumper plugs with matte DuPont crimp housings, wire-colored strain collars, and silver male pins seated cleanly into exact breadboard holes; honors `wireSettings.colorByMeaning` and highlights selected wires with pulsing emissive glow.
- **3D Wire, Pin & Breadboard Hole Inspection (`src/viewer3d/circuit3dLayout.ts`, `src/components/viewer3d/Circuit3DViewer.tsx`):** Added `findNearestBreadboardHole3D`, `resolvePinLiveTelemetry3D`, and `describeWireInspection3D`. Clicking any 3D jumper wire selects it in the store/inspector and displays its name, endpoints, net, live voltage, and live current. Clicking any breadboard hole (zero extra picking meshes) highlights that exact hole with a pulsing amber 3D beacon and displays its friendly label (e.g. `c3`, `top + rail, hole 5`) and live voltage. Added `disposeObject3DTree` GPU cleanup and fixed the `prevPartCountRef` auto-reframe bug.
- **Wave 2 Tests (`tests/preview3d.test.ts`):** Verified 400/830 breadboard hole mapping, rotated hole hit detection, center DIP gap rejection, legacy `breadboard` normalization (`c1a` -> `d1`), exact jumper hole seating, and live wire/hole voltage & current inspection (`7/7` passing in `preview3d.test.ts`).

### Verification Snapshot (Wave 2)
- `npm.cmd run typecheck`: **0 errors**
- `npx.cmd vitest run`: **24/24 test files passed, 143/143 tests passed**
- `npm.cmd run build`: **Built cleanly** (`Circuit3DViewer` lazy chunk `48.54 kB` / `16.01 kB` gzip)
- Headless Chrome 3D Preview (`Std 3D`, default GPU): **60 FPS**, **0 console/runtime errors**
- Scope check: solver (`mnaSolver.ts`), 2D router (`wireRouter.ts`), Sparky chat/builder/voice/2D mascot, and 2D canvas (`CircuitCanvas.tsx`) untouched.
- Screenshots saved in conversation artifacts: `wave2_3d_breadboards_jumpers.png`, `wave2_3d_hole_selected_voltage.png`, `wave2_3d_wire_selected_voltage.png`.

### Next Step (Awaiting User "continue")
- **3D Preview — Wave 3:** Audit and polish accurate 3D models for the 20 most common parts with true proportions, plus add optional `model3d` descriptors to their part definition files.

---

## Earlier Completed Work (2026-12-28)
**Previous Stage:** Level Two Upgrade Part One — All 6 Waves Complete & Verified (Ready for Review, Not Pushed)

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
