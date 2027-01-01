# CircuitForge Progress

**Last Updated:** 2027-01-02
**Current Stage:** 3D Circuit Preview — Wave 3 Complete & Verified (Local Commit Only, Not Pushed)

---

## 3D Preview Progress

### Wave 1 — Foundation (Pre-existing in `7030600` / `b66ac98`, Verified Intact)
- Added `2D | 3D` toggle pill in `TopNavPill.tsx` (`viewMode` in `useUiStore.ts`).
- Lazy-loaded `Circuit3DViewer` only when 3D view opens.
- Single shared circuit state, soft cutting-mat scene, mouse/touch `OrbitControls`, `Reset` / `Top` / `Front` / `Side` presets, friendly `No-WebGL` fallback, and proportional part/pin placement.

### Wave 2 — Wires and Breadboards (Completed 2027-01-02, commit `8b79093`)
- High-res 400-pt & 830-pt (split-rail) ABS breadboards with chamfered sockets, dovetail tabs, polarity markers, silkscreen, and tight rectangular selection frames.
- Realistic DuPont jumper wires with crimp housings, color collars, silver tips seated in exact holes, `colorByMeaning`, and pulsing selection highlight.
- Live 3D click inspection for wires, component pins, and breadboard holes with glowing amber beacon & `disposeObject3DTree` GPU cleanup.

### Wave 3 — Accurate 3D Models for 20 Common Parts & `model3d` Hook (Completed 2027-01-02)
- **Plugin `model3d` Hook (`src/parts/definitions/*.tsx`, `CONTRIBUTING.md`):** Added explicit `model3d: { kind }` descriptors across the 20 core parts and key variants (`breadboard`, `breadboard-full`, `resistor`, `led`, `battery`, `battery-holder`, `push-button`, `toggle-switch`, `slide-switch`, `potentiometer`, `capacitor`, `ceramic-capacitor`, `npn-transistor`, `timer-555`, `l293d`, `lm358`, `lm393`, `hc595`, `cd4017`, `uln2003`, `arduino-uno`, `arduino-nano`, `esp32-devkit`, `servo`, `dc-motor`, `buzzer`, `oled-ssd1306`, `lcd-16x2`, `ultrasonic-hcsr04`) without altering pins, electrical models, checker rules, or 2D SVGs. Documented the optional `model3d` field in `CONTRIBUTING.md`.
- **Upgraded Procedural 3D Models (`src/viewer3d/models3d.ts`):**
  - Exported `resolvePart3DModelKind(def)` and `isSpecialized3DPart(def)` (mapping DIP ICs -> `'dip-ic'`, TO-92 -> `'to92'`, TO-220 -> `'to220'`).
  - Added Node/SSR-safe canvas helpers (`createCanvas2D` + `makeFallbackTexture`) so 3D model construction runs cleanly inside Vitest unit tests.
  - Upgraded all 20 common parts to match 2D colors, markings, pin alignments, and proportions: 4/5-band resistor tolerance gap & metallic gold/silver sheen; translucent LED cathode flat notch & internal anvil/post silhouettes; 9V PP3 copper band & horizontal snap studs + open-top AA holder with cells; Omron B3F tactile button rivets; fixed `slide-switch` orange knob direction & `toggle-switch` throw direction; WH148 potentiometer wafer & value label; electrolytic capacitor K-vent top & polarity print; ceramic disc live EIA code (`104`); TO-92 laser print & TO-220 heatsink tab; DIP IC half-moon Pin-1 notch, orange dot & gull-wing leads; Arduino Uno R3 full headers/ICSP/reset/crystal/mounting holes; Arduino Nano V3 Mini-USB/TQFP/ICSP; ESP32 DevKit antenna/RF shield/`EN`+`BOOT`/`CP2102`/`AMS1117`; SG90 servo 3-wire JR ribbon; FA-130 DC motor copper tabs; TMB12A05 piezo buzzer brass diaphragm & `+` mark; OLED SSD1306 mounting holes & flex ribbon; LCD 16×2 16-pin header & mounting holes; HC-SR04 dual `T`/`R` cans, crystal & 4-pin header.
- **Wave 3 Tests (`tests/preview3d.test.ts`):** Added verification that all 26 core/variant part IDs declare `model3d.kind`, resolve to specialized 3D models, build exact pin counts and true relative proportions, update dynamic 4/5-band resistor & slide-switch geometry, and invoke custom `model3d.build` hooks (`9/9` passing).

### Verification Snapshot (Wave 3)
- `npm.cmd run typecheck`: **0 errors**
- `npx.cmd vitest run`: **24/24 test files passed, 145/145 tests passed**
- `npm.cmd run build`: **Built cleanly** (`Circuit3DViewer` lazy chunk `60.45 kB` / `19.19 kB` gzip)
- Headless Chrome 3D Showcase (`Std 3D`, 27 parts on mat, default GPU): **42–49 FPS**, **0 console/runtime errors**
- Minor polish note: tall DIP-16 IC top silkscreen (`L293DNE`, `SN74HC595N`) uses a 2:1 label texture and can be switched to a portrait texture aspect ratio in a future polish pass.
- Screenshots saved in conversation artifacts: `wave3_3d_20_parts_overview.png`, `wave3_3d_boards_displays_sensors.png`, `wave3_3d_passives_ics_actuators.png`.

### Next Step (Awaiting User "continue")
- **3D Preview — Wave 4:** Live simulation in 3D (verify & polish glowing LEDs at real brightness, spinning motors & fans at speed, moving servos, live OLED/LCD readouts, smoking burned-out parts, moving current dots, clicking parts -> inspector, screenshot button & auto-rotate).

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
