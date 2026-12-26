# Sparky AI Proxy Setup Guide (Cloudflare Workers Free Tier)

This guide gets Sparky working instantly for every CircuitForge student—with **zero API keys** stored in the frontend or repository.

> **Security rule:** Never paste your `GEMINI_API_KEY` into any code, config, or `.toml` file. You will store it encrypted inside Cloudflare using `wrangler secret put`.

---

## Step 1 — Get a Free Gemini API Key & Free Cloudflare Account
1. Visit **Google AI Studio** (`https://aistudio.google.com/apikey`), sign in with Google, click **Create API key**, and keep that browser tab open (don't commit the key anywhere).
2. Create a free account at `https://dash.cloudflare.com/sign-up`.

---

## Step 2 — Install Wrangler (Cloudflare's Deploy Tool)
Open your terminal inside the `sparky-proxy` folder:

```bash
cd sparky-proxy
npm install -g wrangler
```

*(If you prefer not to install globally, you can prefix every command below with `npx wrangler` after running `npm install`.)*

---

## Step 3 — Log In to Cloudflare
Run:

```bash
wrangler login
```

A browser window opens asking to authorize Wrangler. Click **Allow**.

---

## Step 4 — Set Your `GEMINI_API_KEY` Secret
Run:

```bash
wrangler secret put GEMINI_API_KEY
```

When prompted (`Enter a secret value:`), paste your Gemini API key from Google AI Studio and press **Enter**.
Your key stays safely inside Cloudflare's secret vault—never in Git or the browser.

---

## Step 5 — Check Your Allowed Origin & Model (Optional)
Open `sparky-proxy/wrangler.toml`:
- `GEMINI_MODEL` — defaults to `"gemini-flash-latest"` (one setting if you ever want to switch models).
- `ALLOWED_ORIGINS` — defaults to `"https://tejaskillerop.github.io"` plus local dev URLs (`localhost:5173`, `127.0.0.1:5173`, `localhost:4173`, `127.0.0.1:4173`). Update this if you host CircuitForge on a custom domain.

---

## Step 6 — Deploy the Worker
Run:

```bash
wrangler deploy
```

Wrangler prints your live Worker URL, for example:
`https://circuitforge-sparky-proxy.your-name.workers.dev`

---

## Step 7 — Paste the Worker URL into CircuitForge
Open `src/config/sparky.ts` in the main project and replace the placeholder URL:

```ts
export const SPARKY_PROXY_URL =
  import.meta.env.VITE_SPARKY_PROXY_URL ||
  'https://circuitforge-sparky-proxy.your-name.workers.dev';
```

Commit and push `src/config/sparky.ts` (never any secret!), and Sparky will stream answers immediately for every visitor.
