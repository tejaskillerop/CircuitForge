# CircuitForge Progress

**Last Updated:** 2026-12-24
**Current Stage:** Stage 7 — Component Redesign (Wave 1 Complete; Wave 2 Pending) + Breadboard, Selection, Smart Wiring & Wire Settings UI Complete

---

## Finished Today (2026-12-24)

### Stage 7 (Wave 1) — Flat Vector Tactile Component Redesign
- Redrew Wave 1 components (`Arduino Uno R3`, `Resistor`, `LED`, `9V Battery`, `DC Motor`, and `Ground`) with thick dark outlines, muted slate/gunmetal bodies, fine grain/silkscreen, orange pin rings, and live color bands (`IEC 60062` + tolerance band) for resistors (`tests/stage7Wave1.test.ts`).

### Real Breadboards (400-pt & 830-pt), Pin/Wire Visibility & Selection
- Replaced the 6-column breadboard with accurate **Half-Size (400 tie points)** and **Full-Size (830 tie points)** breadboards, optional split power rails, visible plug tips seated above the board, and `tests/breadboardAndSelection.test.ts`.
- Fixed breadboard hover to highlight **only the hovered hole** in yellow with an exact hole label (e.g., `top - rail, hole 5`) and added an opt-in **Show connections** toggle (off by default).
- Added **`Ctrl+A` / `Cmd+A`** multi-selection for canvas parts and wires (`Delete`, group drag, `Esc`, `Ctrl+Z`) while preserving normal text selection inside the Code Editor, Sparky chat, and inputs.

### Smart Wire Routing, Tidy & Wire Settings UI/UX
- Added routing styles (`Curved`, `Right angle` with obstacle avoidance & bridge hops, `Straight`, `45° Corners`), wire thickness, moving current dots, net labels, `Color by meaning`, highlight-net-on-click, and **Tidy** auto-layout with one-step Undo (`tests/wiringAndTidy.test.ts`).
- Built `WireSettingsPanel.tsx` (`Apply`, `Cancel`, `Reset to Default`, custom `<input type="color">` picker, and project persistence), removed the duplicate `Classic – Matte jumper` option so `Curved` is the sole curved option, and moved the `Custom` button inside the `Wire` toolbar button dropdown in `BottomDock.tsx`.
- Added and verified four visual themes (**Dark Glass**, **Midnight Blue**, **Cyberpunk Neon**, **Clean Light**) alongside semantic popover variables (`.glass-popover`) and `.glass-accent-btn` hover specificity fixes in `src/styles/glass.css`.

---

## Half Done
- **Stage 7 Wave 2 (Remaining Parts Redesign):** Wave 1 (`Arduino Uno R3`, `Resistor`, `LED`, `9V Battery`, `DC Motor`, `Ground`) is complete; remaining parts in `src/parts/definitions/` still need the Stage 7 flat vector tactile redraw.

---

## Known Bugs / Minor Polish Notes
1. **Radial Dial Internal Badge Overlap:** Inside `src/components/glass/RadialDialMenu.tsx`, the secondary `Report` text button overlaps slightly with the adjacent `Waveform Scope` arc orb when expanded.
2. **Behavioral Models vs. Full Silicon:** ESP32/ESP8266/Pi Pico sketches run via simplified 3.3V behavioral GPIO/ADC channel mapping on the shared runtime (`Wi-Fi`, `BLE`, `PIO`, `I2C` packets, and transient `ngspice` waveforms are simplified models).
3. **Node Test Warning:** Vitest logs a harmless Node `--localstorage-file` experimental warning during store initialization in Stage 4 tests.

---

## Exact Next Step
Complete **Stage 7 Wave 2** (redraw the remaining components in `src/parts/definitions/` in the flat vector tactile style with exact datasheet pins and tests), then nudge the `Report` pill offset in `src/components/glass/RadialDialMenu.tsx` and capture `docs/screenshots/*.png` before deploying to GitHub Pages.
