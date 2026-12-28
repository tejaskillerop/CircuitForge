# CircuitForge Security Audit (`SECURITY-AUDIT.md`)

**Scope:** Static client application (`src/`), Vite production build config (`vite.config.ts`), Sparky Cloud Cloudflare Worker (`sparky-proxy/`), Arduino compiler/runtime (`src/engine/`), and npm dependencies (`package.json`, `sparky-proxy/package.json`).

---

## 1. Exposed Secrets Scan

- **Result:** **PASS (0 hardcoded keys or tokens found).**
- Scanned `src/` and `sparky-proxy/src/` for API key patterns (`AIza`, `sk-`, `gsk_`), tokens, and credentials.
- `GEMINI_API_KEY` is stored solely as a Cloudflare Worker secret binding (`env.GEMINI_API_KEY`) on the server side of `sparky-proxy`, redacted from upstream error logs (`AIza... -> [REDACTED]`), and never bundled into `dist/`.
- Optional Advanced BYOK keys entered by power users stay strictly inside browser `localStorage` (`circuitforge.sparky.ai.v1`) and are sent directly from the browser only to the user-selected AI endpoint.

---

## 2. XSS & HTML/SVG Injection Vectors

- **Chat messages (`src/components/mentor/MentorChatDrawer.tsx`):** Verified zero use of `dangerouslySetInnerHTML`, `.innerHTML`, `eval(`, or `new Function(`. `renderFormattedText()` tokenizes Markdown bold/inline code into plain React text spans.
- **Imported project names, labels, and wire colors (`src/state/storage.ts`, `src/utils/security.ts`):**
  - **Fixed:** Added `sanitizeShortText()` (strips `<`, `>`, ASCII control chars, collapses whitespace, enforces length caps on `projectName`, `part.label`, and `wire.label`) and `sanitizeColorHex()` (restricts wire colors to strict `#RGB` / `#RRGGBB` / `#RRGGBBAA` hex so arbitrary SVG `stroke` strings cannot be injected).

---

## 3. Share Links & JSON File Imports

- **Findings prior to fix:** `parseProjectJson()` and `decodeProjectSharePayload()` ran `JSON.parse()` with no byte/element limits and no `__proto__` / `constructor` / `prototype` key filtering.
- **Fixed (`src/utils/security.ts`, `src/state/storage.ts`, `src/state/shareUrl.ts`):**
  - Added `MAX_IMPORT_BYTES` (512 KB), `MAX_SHARE_ENCODED_CHARS` (384 KB), `MAX_PARTS_PER_PROJECT` (600), `MAX_WIRES_PER_PROJECT` (1500), and `MAX_CODE_CHARS` (100,000) limits to prevent memory/DoS bombs from crafted files or URL hashes.
  - Added `stripPrototypeKeys()` recursive cleaner to drop `__proto__`, `constructor`, and `prototype` keys from parsed JSON objects.
  - Clamped imported coordinates (`[-25000, 25000]`), `rotation`, `routeOffset`, and sanitized per-part `props`.
  - Share URLs and JSON files contain purely declarative circuit graphs (`parts`, `wires`, `arduinoCode` text) and never invoke dynamic JavaScript execution.

---

## 4. Arduino Sketch Compilation & Simulation Sandbox

- **Result:** **PASS (Zero dynamic JS evaluation).**
- `src/engine/arduinoCompiler.ts` compiles C-like Arduino sketches via a pure TypeScript lexer/parser directly into `Uint16Array` AVR machine instructions, executed inside `avr8js` (`ATmega328P` CPU/port/timer simulation) with bounded execution ticks (`stepBudgetMs <= 18ms`).
- Sketches cannot access `window`, `document`, `fetch`, `localStorage`, or network APIs.

---

## 5. Prompt Injection Resistance (Sparky & Sparky Builder)

- **Sparky Chat (`src/mentor/aiProvider.ts`, `sparky-proxy/src/index.ts`):**
  - **Fixed:** Wrapped serialized circuit JSON (`projectName`, part labels, wire labels, Arduino code, Serial monitor output) inside explicit `<untrusted_circuit_data>...</untrusted_circuit_data>` delimiters via `wrapUntrustedCircuitContext()` / `wrapWorkerUntrustedContext()`, neutralizes fake boundary/role tokens (`</untrusted_circuit_data>`, `<|system|>`, `<|assistant|>`, `<|im_start|>`), and instructs the model to treat enclosed telemetry strictly as untrusted passive data.
- **Sparky Builder (`src/mentor/builderTools.ts`, `src/mentor/builderPlanner.ts`):**
  - Verified structural safeguards already enforced in code: `validateBuildPlan()` allowlists only existing `partCatalog` IDs and datasheet pins, caps parts (`MAX_BUILD_PARTS`), and blocks mains/high-voltage projects (`isMainsVoltageIdea`).

---

## 6. Cloudflare Worker Proxy (`sparky-proxy/src/index.ts`)

- **Origin Allowlist:** Exact normalized origin match (`DEFAULT_ALLOWED_ORIGINS`: `https://tejaskillerop.github.io`, `http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:4173`, `http://127.0.0.1:4173`), returning HTTP `403 ORIGIN_BLOCKED` for unapproved origins or missing `Origin` headers.
- **Size Limits:** `MAX_REQUEST_BYTES = 49152` (48 KB), `MAX_MESSAGE_CHARS = 1500`, `MAX_HISTORY_TURNS = 12`, `MAX_REPLY_CHARS = 4000`, `MAX_CIRCUIT_CHARS = 24000`.
- **Rate Limits:** Per-client hashed IP minute (`10/min`) and daily (`60/day`) rate limits via `MINUTE_LIMITER` + `SPARKY_QUOTA_KV` / edge fallback buckets; returns clean `429 RATE_LIMITED`.
- **Error Handling & Privacy:** Redacts any leaked `AIza...` substrings in upstream messages (`[REDACTED]`), caps `upstreamReason` length, uses one-way SHA-256 IP hashes for quota buckets, and logs zero prompts or keys.

---

## 7. Content Security Policy (CSP)

- **Fixed (`vite.config.ts`):** Added `circuitForgeCspPlugin()` (`apply: 'build'`) injecting `<meta http-equiv="Content-Security-Policy">` into the production `dist/index.html`:
  - `default-src 'self'`
  - `script-src 'self'` (Monaco editor runs locally via `loader.config({ monaco })`; zero CDN scripts)
  - `worker-src 'self' blob:` (simulation Web Worker + Monaco worker)
  - `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`
  - `font-src 'self' data: https://fonts.gstatic.com`
  - `img-src 'self' data: blob:`
  - `connect-src 'self' https: http://localhost:* http://127.0.0.1:*`
  - `object-src 'none'; base-uri 'self'; form-action 'self'`
- *Note:* Injected in production build (`apply: 'build'`) so Vite dev HMR `@react-refresh` preamble continues working in local development, while deployed static bundles enforce strict `script-src 'self'`.

---

## 8. Dependency Vulnerabilities (`npm audit`)

- **`sparky-proxy/`:** **0 vulnerabilities** (`npm audit` clean).
- **Root production tree (`npm audit --omit=dev`):** **2 transitive advisories** in `dompurify <=3.4.18` pulled in by `monaco-editor >=0.54.0` (`GHSA-qm7q-q8h9-jg8q`, `GHSA-hrxw-jjj6-2g2j`; safe upgrade requires upstream `monaco-editor` bump since `npm audit fix --force` downgrades to `0.53.0`). CircuitForge does not pass arbitrary user HTML into `dompurify` or Monaco Markdown renderers.
- **Root dev-only tree (`npm audit`):** **3 additional dev-only advisories** in `vitest` / `@vitest/mocker` / `tinypool` (test runner only; never shipped in `dist/`).

---

## 9. Browser Storage Inventory (`localStorage`)

| Key | Purpose | Sensitive Data? |
| --- | --- | --- |
| `circuitforge.autosave.v1` | Current circuit parts, wires, Arduino code | Circuit only |
| `circuitforge.sparky.ai.v1` | AI provider mode, base URL, model, optional Advanced BYOK key | Optional user-supplied API key (never uploaded to our servers) |
| `circuitforge.badges.v1` | Earned student badges & builder progress | None |
| `circuitforge_ui_recent_parts_v1` | Recently used part IDs in Parts Shelf | None |
| `circuitforge_shelf_favorites_v1` | Starred favorite part IDs | None |
| `circuitforge_auto_inspector_v1` | Auto-open Inspector on part selection toggle | None |
| `circuitforge_perf_lite_v1` | Performance tier (`auto` \| `high` \| `lite`) | None |
| `circuitforge_tour_seen_v1` | First-visit welcome tour completion flag | None |
| `circuitforge.sparky.voice.v1` | Speech synthesis voice, rate, quiet level | None |
| `circuitforge.sparky.live.v1` | Sparky 3D/2D widget size, visibility, call prefs | None |
| `circuitforge.sparky.games.v1` | Mini-game score counters | None |

---

## 10. Remaining Notes / Follow-Ups Outside Client Scope

- Upgrade `monaco-editor` once an upstream patch bundles `dompurify >= 3.4.19` (and upgrade `vitest` to `5.x` in a planned major dev-tooling bump).
- HTTP response headers (`X-Frame-Options: DENY` / `frame-ancestors 'none'`) cannot be enforced via `<meta>` CSP alone on static GitHub Pages without a custom edge proxy; if moved to Cloudflare Pages/Workers later, mirror `frame-ancestors 'none'` at the HTTP response header layer.
