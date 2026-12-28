import { SerializedCircuitProject, parseProjectJson } from './storage';
import { MAX_IMPORT_BYTES, MAX_SHARE_ENCODED_CHARS } from '@/utils/security';

const HASH_PREFIX = '#project=';

/** Encodes a project into a compact URL-safe UTF-8 Base64 string for static zero-backend link sharing. */
export function encodeProjectSharePayload(project: SerializedCircuitProject): string {
  const json = JSON.stringify(project);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return base64;
}

export function decodeProjectSharePayload(encoded: string): SerializedCircuitProject {
  if (typeof encoded !== 'string' || encoded.length > MAX_SHARE_ENCODED_CHARS) {
    throw new Error('Shared circuit link exceeds safe payload size.');
  }
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
  const binary = atob(padded);
  if (binary.length > MAX_IMPORT_BYTES) {
    throw new Error('Decoded shared project exceeds 512 KB safety limit.');
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const json = new TextDecoder().decode(bytes);
  return parseProjectJson(json);
}

export function buildShareUrl(project: SerializedCircuitProject, currentHref?: string): string {
  const base = (currentHref ?? (typeof window !== 'undefined' ? window.location.href : 'https://circuitforge.local/')).split('#')[0];
  return `${base}${HASH_PREFIX}${encodeProjectSharePayload(project)}`;
}

export function readSharedProjectFromHash(hashString?: string): SerializedCircuitProject | null {
  const raw = hashString ?? (typeof window !== 'undefined' ? window.location.hash : '');
  if (!raw || !raw.startsWith(HASH_PREFIX)) return null;
  try {
    return decodeProjectSharePayload(raw.slice(HASH_PREFIX.length));
  } catch {
    return null;
  }
}
