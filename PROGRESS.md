# CircuitForge Progress

**Last Updated:** 2027-01-02
**Current Stage:** 3D Circuit Preview — ALL 5 WAVES COMPLETE & VERIFIED (Local Commits Only, Not Pushed)

---

## 3D Preview Progress

### Wave 1 — Foundation (Pre-existing in `7030600` / `b66ac98`, Verified Intact)
- `2D | 3D` toggle, lazy `Circuit3DViewer`, camera presets, shared store state, `No-WebGL` fallback.

### Wave 2 — Wires and Breadboards (Completed 2027-01-02, commit `8b79093`)
- High-res 400-pt & 830-pt (split-rail) ABS breadboards, DuPont jumper wires, live 3D wire/pin/hole voltage inspection, tight rectangular selection frames, and `disposeObject3DTree`.

### Wave 3 — Accurate 3D Models for 20 Common Parts & `model3d` Hook (Completed 2027-01-02, commit `eb1851b`)
- Added `model3d` descriptors across 26 core/variant part files + `CONTRIBUTING.md`, upgraded all 20 common procedural 3D models, Node-safe canvas helpers, and Wave 3 unit tests.

### Wave 4 — Live Simulation in 3D (Completed 2027-01-02, commit `2e8771c`)
- Pure live simulation evaluators (`src/viewer3d/liveSimulation3d.ts`), 3D `fan-12v-pwm` & `seven-segment`, red-hot resistors & universal burnout smoke, OLED live status line, gentle `autoRotateSpeed = 1.1`, `Shot` -> `Saved!` confirmation, and responsive FPS pill.

### Wave 5 — Performance, Sparky 3D & Final Verification (Completed 2027-01-02)
- **Sparky 3D Companion (`src/viewer3d/sparky3dHelper.ts`):** Added Node/SSR-safe face canvas fallback, pre-allocated parabolic arc `pointerBeam` (zero per-frame allocations) + floating inverted cone `pointerTip`, full click-passthrough (`pickKind: 'fx'`), `reducedMotion` calm pose support, and complete geometry/material disposal.
- **Old-Laptop Performance & Pause Loop (`src/viewer3d/models3d.ts`, `src/viewer3d/liveSimulation3d.ts`, `src/components/viewer3d/Circuit3DViewer.tsx`):**
  - Shared unit-height pin lead geometry scaled per pin (~95% fewer `BufferGeometry` allocations).
  - Two-tier `evaluate3DPerformanceWatchdog` (`VIEWER_3D_PERF_BUDGET`: `maxLights: 2`, `shadowsEnabled: false`; hides Sparky first on `<36 FPS` or `>=65` parts; switches to `Lite 3D` after 2× `<28 FPS` windows or immediately `<18 FPS`).
  - True `cancelAnimationFrame` loop shutdown when `document.hidden` or `viewMode !== '3d'`, plus idle demand rendering when paused in `Lite 3D` / `prefers-reduced-motion`.
- **Wave 5 Tests (`tests/preview3d.test.ts`):** Verified 100% part/wire placement across every Minor & Major `STARTER_EXAMPLES` circuit, generic box fallbacks (`mpu6050`, `hc-05`), Sparky 3D pointing/click-passthrough/disposal, and performance budget/watchdog thresholds (`14/14` passing).

### Final Verification & Frame Rate Benchmark (Wave 5)
- `npm.cmd run typecheck`: **0 errors**
- `npx.cmd vitest run`: **24/24 test files passed, 150/150 tests passed** (incl. `14/14` in `tests/preview3d.test.ts`)
- `npm.cmd run build`: **Built cleanly** (`Circuit3DViewer` lazy chunk `70.88 kB` / `22.44 kB` gzip)
- Lazy loading check: **`0`** `Circuit3DViewer` chunks in 2D mode → **`1`** chunk after opening 3D.
- Console/Runtime errors across all circuits & stress benchmark: **`0`**.

| Circuit / Angle | Mode | Measured FPS (`rAF` / HUD) | Screenshot |
| --- | --- | --- | --- |
| Circuit 1: Uno + 400-pt BB + LED + OLED (Running, Iso/`Reset`) | `Std 3D` | **60 / 60 FPS** | `final_3d_circuit1_breadboard_uno_running_iso.png` |
| Circuit 2: L293D + DC Motor + 12V Fan + Servo (Running, `Front`) | `Std 3D` | **61 / 60 FPS** | `final_3d_circuit2_motor_l293d_fan_servo_front.png` |
| Circuit 3: ESP32 + 830-pt BB + HC-SR04 + LCD + 7-Seg (`Side`, Sparky pointing) | `Std 3D` | **60 / 60 FPS** | `final_3d_circuit3_esp32_ultrasonic_lcd_side.png` |
| Stress: 100 parts + 198 wires | `Std 3D` (Sparky auto-hidden) | **37 / 36 FPS** | — |
| Stress: 100 parts + 198 wires | `Lite 3D` | **61 / 60 FPS** | — |

### Next Step
- Ready for final user review (not pushed to GitHub). Push with `git push origin main` whenever approved.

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
