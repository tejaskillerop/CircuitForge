# CircuitForge

**CircuitForge** is an open-source, offline-capable, browser-based electronics circuit & microcontroller simulator built for ECE students — from a single LED + resistor to full Arduino & sensor builds.

- **Live Demo:** `https://<your-username>.github.io/circuitforge/` *(enabled via GitHub Pages workflow)*
- **License:** [MIT](./LICENSE)
- **Contributing:** [CONTRIBUTING.md](./CONTRIBUTING.md)

---

## Key Features
- **169 Datasheet-Backed Parts:** MCUs & dev boards (`Arduino Uno/Nano/Mega/Leonardo/Pro Mini/Nano Every`, `ESP32`, `ESP32-S3`, `ESP32-C3`, `ESP8266`, `Raspberry Pi 4 / Zero 2 W / Pico / Pico W`, `STM32 Blue Pill`, `Teensy 4.0`, `ATtiny85`, `ATmega328P`, `micro:bit`), passives, diodes, switches, transistors/MOSFETs, regulators, ICs, environment-slider sensors, displays, motors, wireless modules, and lab tools.
- **Real Circuit Physics:** Modified Nodal Analysis (MNA) DC solver with Ohm's law, Kirchhoff's laws, LED forward drops, battery internal resistance, and Web Worker offloading on large circuits.
- **Arduino Execution (`avr8js`):** In-browser Monaco code editor, compiler, Serial Monitor, and live GPIO-driven simulation.
- **Smart Checker & Result Report:** Plain-English diagnostics highlighting exact pins, parts, and wires, plus a buyable Bill of Materials (BOM) export.
- **Pro Workspace & Wiring:** 400-pt & 830-pt breadboards, smart orthogonal/curved/45°/straight wire routing, one-click Tidy layout, searchable Favorites shelf, Waveform Scope, and 11 glass themes (`Dark Glass`, `Midnight Blue`, `Cyberpunk Neon`, `Clean Light`, and more).
- **Offline PWA & Privacy First:** Installs as a Progressive Web App, runs offline after the first visit, includes automatic + manual **Lite Mode**, and keeps all circuits, sketches, and BYOK AI keys strictly in your browser.
- **Sparky AI Mentor:** Works out of the box with no API key via a rate-limited Cloudflare Worker proxy, automatic offline Basic Checks fallback, and an optional own-key backup under Advanced settings.

---

## Screenshots
- Place release screenshots in `docs/screenshots/` (`dark-glass.png`, `midnight-blue.png`, `cyberpunk-neon.png`, `clean-light.png`).

---

## Run Locally
```bash
npm install
npm run dev
```

### Verification Commands
```bash
npm run typecheck   # TypeScript strict check
npm test            # Vitest unit & datasheet pin-count suite
npm run build       # Production static bundle in dist/
npm run preview     # Preview production bundle locally
```

---

## Deploy to GitHub Pages
1. Create a public GitHub repository (for example, `circuitforge`).
2. Push your code to the `main` branch (`git push -u origin main`).
3. In GitHub, open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
4. Every push to `main` automatically runs typecheck, Vitest, `VITE_BASE_PATH=/<repo>/ npm run build`, and deploys `dist/` to `https://<your-username>.github.io/<repo>/`.
