import { BACKDROP_THEMES, BackdropId } from '@/app/themes';
import { normalizeLegacyBreadboardPinId } from '@/parts/definitions/breadboard';
import {
  DEFAULT_WIRE_SETTINGS,
  PartInstance,
  WireInstance,
  WireSettings,
  WireStyle,
} from '@/parts/types';
import {
  clampCoordinate,
  MAX_CODE_CHARS,
  MAX_IMPORT_BYTES,
  MAX_PARTS_PER_PROJECT,
  MAX_WIRES_PER_PROJECT,
  sanitizeColorHex,
  sanitizePartProps,
  sanitizeRotation,
  sanitizeShortText,
  stripPrototypeKeys,
} from '@/utils/security';

export interface SerializedCircuitProject {
  version: 1;
  projectName: string;
  backdrop: BackdropId;
  parts: PartInstance[];
  wires: WireInstance[];
  arduinoCode: string;
  wireSettings?: WireSettings;
  wireColor?: string;
  savedAt: string;
}

const VALID_WIRE_STYLES = new Set<WireStyle>([
  'curved',
  'right-angle',
  'classic',
  'straight',
  'octilinear',
]);

export function sanitizeWireSettings(raw?: Partial<WireSettings> | null): WireSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_WIRE_SETTINGS };
  return {
    style:
      typeof raw.style === 'string' && VALID_WIRE_STYLES.has(raw.style as WireStyle)
        ? (raw.style as WireStyle)
        : DEFAULT_WIRE_SETTINGS.style,
    thickness:
      typeof raw.thickness === 'number' && Number.isFinite(raw.thickness)
        ? Math.min(7, Math.max(1.5, raw.thickness))
        : DEFAULT_WIRE_SETTINGS.thickness,
    showCurrentDots:
      typeof raw.showCurrentDots === 'boolean'
        ? raw.showCurrentDots
        : DEFAULT_WIRE_SETTINGS.showCurrentDots,
    colorByMeaning:
      typeof raw.colorByMeaning === 'boolean'
        ? raw.colorByMeaning
        : DEFAULT_WIRE_SETTINGS.colorByMeaning,
    highlightNetOnClick:
      typeof raw.highlightNetOnClick === 'boolean'
        ? raw.highlightNetOnClick
        : DEFAULT_WIRE_SETTINGS.highlightNetOnClick,
  };
}

const AUTOSAVE_KEY = 'circuitforge.autosave.v1';

export function saveProjectToLocalStorage(project: SerializedCircuitProject): void {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(project));
  } catch {
    // Ignore quota or storage restriction errors cleanly
  }
}

export function loadProjectFromLocalStorage(): SerializedCircuitProject | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    return parseProjectJson(raw);
  } catch {
    return null;
  }
}

export function parseProjectJson(raw: string): SerializedCircuitProject {
  if (typeof raw !== 'string' || raw.length > MAX_IMPORT_BYTES) {
    throw new Error('Project file is too large (maximum 512 KB).');
  }
  const parsed = stripPrototypeKeys<Partial<SerializedCircuitProject>>(JSON.parse(raw));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid project file format.');
  }
  if (!Array.isArray(parsed.parts) || !Array.isArray(parsed.wires)) {
    throw new Error('Project JSON must include parts and wires arrays.');
  }
  if (parsed.parts.length > MAX_PARTS_PER_PROJECT || parsed.wires.length > MAX_WIRES_PER_PROJECT) {
    throw new Error(
      `Project exceeds safety limits (${MAX_PARTS_PER_PROJECT} parts, ${MAX_WIRES_PER_PROJECT} wires).`
    );
  }

  const normalizedParts: PartInstance[] = parsed.parts
    .filter((p): p is PartInstance => Boolean(p && typeof p === 'object' && typeof p.partId === 'string'))
    .map((p, idx) => ({
      instanceId: sanitizeShortText(p.instanceId, `part_${idx}`, 64),
      partId: sanitizeShortText(p.partId, '', 64),
      x: clampCoordinate(p.x, 0),
      y: clampCoordinate(p.y, 0),
      rotation: sanitizeRotation(p.rotation),
      label: typeof p.label === 'string' ? sanitizeShortText(p.label, '', 48) || undefined : undefined,
      props: sanitizePartProps(p.props),
    }))
    .filter((p) => p.partId.length > 0);

  const partIdMap = new Map(normalizedParts.map((p) => [p.instanceId, p.partId]));
  const normalizedWires: WireInstance[] = parsed.wires
    .filter(
      (w): w is WireInstance =>
        Boolean(
          w &&
            typeof w === 'object' &&
            w.from &&
            typeof w.from.partInstanceId === 'string' &&
            typeof w.from.pinId === 'string' &&
            w.to &&
            typeof w.to.partInstanceId === 'string' &&
            typeof w.to.pinId === 'string'
        )
    )
    .map((w, idx) => {
      const fromPartId = partIdMap.get(w.from.partInstanceId) ?? '';
      const toPartId = partIdMap.get(w.to.partInstanceId) ?? '';
      const rawFromPin = sanitizeShortText(w.from.pinId, '', 64);
      const rawToPin = sanitizeShortText(w.to.pinId, '', 64);
      const routeOffset =
        typeof w.routeOffset === 'number' && Number.isFinite(w.routeOffset)
          ? Math.max(-2000, Math.min(2000, w.routeOffset))
          : undefined;
      return {
        id: sanitizeShortText(w.id, `wire_${idx}`, 64),
        from: {
          partInstanceId: sanitizeShortText(w.from.partInstanceId, '', 64),
          pinId: normalizeLegacyBreadboardPinId(fromPartId, rawFromPin),
        },
        to: {
          partInstanceId: sanitizeShortText(w.to.partInstanceId, '', 64),
          pinId: normalizeLegacyBreadboardPinId(toPartId, rawToPin),
        },
        color: sanitizeColorHex(w.color, '#ff6a3d'),
        label: typeof w.label === 'string' ? sanitizeShortText(w.label, '', 36) || undefined : undefined,
        ...(routeOffset !== undefined ? { routeOffset } : {}),
      };
    });

  return {
    version: 1,
    projectName: sanitizeShortText(parsed.projectName, 'Untitled Circuit', 64),
    backdrop:
      typeof parsed.backdrop === 'string' && parsed.backdrop in BACKDROP_THEMES
        ? (parsed.backdrop as BackdropId)
        : 'sunset-clouds',
    parts: normalizedParts,
    wires: normalizedWires,
    arduinoCode:
      typeof parsed.arduinoCode === 'string'
        ? parsed.arduinoCode.replace(/\u0000/g, '').slice(0, MAX_CODE_CHARS)
        : DEFAULT_ARDUINO_CODE,
    wireSettings: sanitizeWireSettings(parsed.wireSettings),
    wireColor:
      typeof parsed.wireColor === 'string'
        ? sanitizeColorHex(parsed.wireColor, '#ff6a3d')
        : undefined,
    savedAt:
      typeof parsed.savedAt === 'string'
        ? sanitizeShortText(parsed.savedAt, new Date().toISOString(), 40)
        : new Date().toISOString(),
  };
}

export function downloadProjectJson(project: SerializedCircuitProject): void {
  const slug = project.projectName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'circuitforge-project';
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug}.circuitforge.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export const DEFAULT_ARDUINO_CODE = `// CircuitForge — Arduino Uno Sketch
const int LED_PIN = 13;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("CircuitForge ready!");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(500);
  digitalWrite(LED_PIN, LOW);
  delay(500);
}
`;
