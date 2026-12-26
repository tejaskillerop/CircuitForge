/**
 * Single configuration file for Sparky's hosted Cloudflare Worker proxy.
 * After deploying `sparky-proxy/`, paste your `*.workers.dev` URL below
 * (or set `VITE_SPARKY_PROXY_URL` at build time).
 */
export const SPARKY_PROXY_URL: string =
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_SPARKY_PROXY_URL?.trim()) ||
  'https://circuitforge-sparky-proxy.tejas-circuitforge.workers.dev';

export function isSparkyProxyConfigured(url: string = SPARKY_PROXY_URL): boolean {
  const clean = url.trim();
  if (!clean) return false;
  if (clean.includes('YOUR-SUBDOMAIN')) return false;
  return /^https?:\/\/.+/i.test(clean);
}
