import { BACKDROP_THEMES, BackdropId } from '@/app/themes';
import { normalizeLegacyBreadboardPinId } from '@/parts/definitions/breadboard';
import {
  DEFAULT_WIRE_SETTINGS,
  PartInstance,
  WireInstance,
  WireSettings,
  WireStyle,
} from '@/parts/types';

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
  const parsed = JSON.parse(raw) as Partial<SerializedCircuitProject>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid project file format.');
  }
  if (!Array.isArray(parsed.parts) || !Array.isArray(parsed.wires)) {
    throw new Error('Project JSON must include parts and wires arrays.');
  }

  const partIdMap = new Map(parsed.parts.map((p) => [p.instanceId, p.partId]));
  const normalizedWires: WireInstance[] = parsed.wires.map((w) => ({
    ...w,
    from: {
      ...w.from,
      pinId: normalizeLegacyBreadboardPinId(partIdMap.get(w.from.partInstanceId) ?? '', w.from.pinId),
    },
    to: {
      ...w.to,
      pinId: normalizeLegacyBreadboardPinId(partIdMap.get(w.to.partInstanceId) ?? '', w.to.pinId),
    },
  }));

  return {
    version: 1,
    projectName: typeof parsed.projectName === 'string' && parsed.projectName.trim()
      ? parsed.projectName
      : 'Untitled Circuit',
    backdrop:
      typeof parsed.backdrop === 'string' && parsed.backdrop in BACKDROP_THEMES
        ? (parsed.backdrop as BackdropId)
        : 'sunset-clouds',
    parts: parsed.parts,
    wires: normalizedWires,
    arduinoCode: typeof parsed.arduinoCode === 'string' ? parsed.arduinoCode : DEFAULT_ARDUINO_CODE,
    wireSettings: sanitizeWireSettings(parsed.wireSettings),
    wireColor: typeof parsed.wireColor === 'string' ? parsed.wireColor : undefined,
    savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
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
