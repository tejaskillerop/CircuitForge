/**
 * Security utilities for sanitizing imported JSON/share URLs, preventing
 * prototype pollution, validating SVG colors, and framing untrusted LLM inputs.
 */

export const MAX_IMPORT_BYTES = 512 * 1024;
export const MAX_SHARE_ENCODED_CHARS = 384 * 1024;
export const MAX_PARTS_PER_PROJECT = 600;
export const MAX_WIRES_PER_PROJECT = 1500;
export const MAX_CODE_CHARS = 100_000;

const BLOCKED_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const STRICT_HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

/**
 * Recursively clones plain JSON data while stripping prototype-pollution keys
 * (`__proto__`, `constructor`, `prototype`) and capping nesting depth.
 */
export function stripPrototypeKeys<T = unknown>(value: unknown, depth = 0): T {
  if (depth > 16 || value === null || typeof value !== 'object') {
    return value as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => stripPrototypeKeys(item, depth + 1)) as unknown as T;
  }
  const clean: Record<string, unknown> = {};
  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (BLOCKED_OBJECT_KEYS.has(key)) continue;
    clean[key] = stripPrototypeKeys((value as Record<string, unknown>)[key], depth + 1);
  }
  return clean as T;
}

/**
 * Normalizes untrusted text fields (project names, labels, tags): strips ASCII control
 * characters and angle brackets, collapses newlines, and clamps length.
 */
export function sanitizeShortText(
  value: unknown,
  fallback: string,
  maxLen = 80
): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value
    .replace(/[\u0000-\u001F\u007F<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

/**
 * Validates strict `#RGB`, `#RRGGBB`, or `#RRGGBBAA` hex colors so SVG/style attributes
 * never accept arbitrary CSS expressions, `url(...)`, or quote-breaking values.
 */
export function sanitizeColorHex(value: unknown, fallback = '#ff6a3d'): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return STRICT_HEX_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

export function clampCoordinate(value: unknown, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(-25000, Math.min(25000, value));
}

export function sanitizeRotation(value: unknown): 0 | 90 | 180 | 270 {
  return value === 0 || value === 90 || value === 180 || value === 270 ? value : 0;
}

export function sanitizePartProps(rawProps: unknown): Record<string, unknown> {
  if (!rawProps || typeof rawProps !== 'object' || Array.isArray(rawProps)) {
    return {};
  }
  const clean: Record<string, unknown> = {};
  const entries = Object.entries(rawProps as Record<string, unknown>).slice(0, 32);
  for (const [key, val] of entries) {
    if (BLOCKED_OBJECT_KEYS.has(key) || key.length > 48) continue;
    if (typeof val === 'number') {
      if (Number.isFinite(val)) clean[key] = val;
    } else if (typeof val === 'boolean') {
      clean[key] = val;
    } else if (typeof val === 'string') {
      clean[key] = sanitizeShortText(val, '', 160);
    }
  }
  return clean;
}

/**
 * Neutralizes prompt-injection delimiter patterns in user-controlled circuit strings
 * and wraps serialized circuit telemetry inside explicit untrusted-data boundaries.
 */
export function wrapUntrustedCircuitContext(
  rawText: string,
  maxChars = 16000
): string {
  const neutralized = rawText
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<\/?untrusted_circuit_data>/gi, '[filtered-tag]')
    .replace(/<\|(?:system|assistant|user|im_start|im_end)\|>/gi, '[filtered-role-token]');

  const clipped =
    neutralized.length > maxChars
      ? `${neutralized.slice(0, maxChars)}\n... [truncated]`
      : neutralized;

  return `<untrusted_circuit_data>\n${clipped}\n</untrusted_circuit_data>`;
}
