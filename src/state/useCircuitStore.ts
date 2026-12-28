import { create } from 'zustand';
import { BackdropId } from '@/app/themes';
import { getPartDefinition } from '@/parts/registry';
import { normalizeLegacyBreadboardPinId } from '@/parts/definitions/breadboard';
import {
  DEFAULT_WIRE_SETTINGS,
  PartInstance,
  WireEndpoint,
  WireInstance,
  WireSettings,
} from '@/parts/types';
import {
  DEFAULT_ARDUINO_CODE,
  loadProjectFromLocalStorage,
  sanitizeWireSettings,
  saveProjectToLocalStorage,
  SerializedCircuitProject,
} from './storage';
import { snapToGrid } from '@/utils/geometry';
import { useUiStore } from './useUiStore';

export type ActiveTool = 'select' | 'wire';

export interface ViewportState {
  x: number;
  y: number;
  zoom: number;
}

export interface CircuitSnapshot {
  parts: PartInstance[];
  wires: WireInstance[];
  arduinoCode?: string;
  projectName?: string;
}

export const WIRE_COLORS = [
  { id: 'orange', label: 'Coral Orange', hex: '#ff6b3d' },
  { id: 'crimson', label: 'VCC Red', hex: '#f43f5e' },
  { id: 'teal', label: 'Emerald Teal', hex: '#14b8a6' },
  { id: 'blue', label: 'Signal Blue', hex: '#3b82f6' },
  { id: 'amber', label: 'Amber Gold', hex: '#f59e0b' },
  { id: 'violet', label: 'Violet', hex: '#8b5cf6' },
  { id: 'slate', label: 'GND Slate', hex: '#334155' },
] as const;

interface CircuitStoreState {
  projectName: string;
  backdrop: BackdropId;
  parts: PartInstance[];
  wires: WireInstance[];
  arduinoCode: string;
  baudRate: number;
  selectedPartIds: string[];
  selectedWireId: string | null;
  selectedWireIds: string[];
  activeTool: ActiveTool;
  wireColor: string;
  wireSettings: WireSettings;
  gridSnap: boolean;
  viewport: ViewportState;
  isRunning: boolean;
  lastSavedAt: string | null;
  past: CircuitSnapshot[];
  future: CircuitSnapshot[];

  setProjectName: (name: string) => void;
  setBackdrop: (backdrop: BackdropId) => void;
  setActiveTool: (tool: ActiveTool) => void;
  setWireColor: (color: string) => void;
  updateWireSettings: (patch: Partial<WireSettings>) => void;
  resetWireSettings: () => void;
  toggleGridSnap: () => void;
  setViewport: (updater: Partial<ViewportState> | ((prev: ViewportState) => ViewportState)) => void;
  resetViewport: () => void;
  setArduinoCode: (code: string) => void;
  setBaudRate: (baud: number) => void;
  toggleRunning: (running?: boolean) => void;

  selectPart: (instanceId: string | null, additive?: boolean) => void;
  selectWire: (wireId: string | null, additive?: boolean) => void;
  setMarqueeSelection: (partIds: string[], wireIds: string[], additive?: boolean) => void;
  selectAll: () => void;
  clearSelection: () => void;

  addPart: (partId: string, x: number, y: number) => string | null;
  movePart: (instanceId: string, x: number, y: number, recordHistory?: boolean, skipGridSnap?: boolean) => void;
  moveParts: (
    updates: Array<{ instanceId: string; x: number; y: number }>,
    recordHistory?: boolean,
    skipGridSnap?: boolean
  ) => void;
  commitSnapshot: (snapshot: CircuitSnapshot) => void;
  setBuilderFrame: (
    nextParts: PartInstance[],
    nextWires: WireInstance[],
    projectName?: string,
    arduinoCode?: string
  ) => void;
  finalizeBuilderHistory: (preBuildSnapshot: CircuitSnapshot) => void;
  rotateSelected: () => void;
  updatePartProps: (instanceId: string, patch: Record<string, unknown>, recordHistory?: boolean) => void;
  deleteSelected: () => void;

  addWire: (from: WireEndpoint, to: WireEndpoint, color?: string) => string | null;
  setWireInstanceColor: (wireId: string, color: string) => void;
  setWiresColor: (wireIds: string[], color: string) => void;
  setWireRouteOffset: (wireId: string, routeOffset: number, recordHistory?: boolean) => void;
  setWireLabel: (wireId: string, label: string) => void;
  deleteWire: (wireId: string) => void;
  applyTidySnapshot: (nextParts: PartInstance[], nextWires: WireInstance[]) => void;

  undo: () => void;
  redo: () => void;
  loadProject: (project: SerializedCircuitProject, clearHistory?: boolean) => void;
  newProject: () => void;
  toSerializedProject: () => SerializedCircuitProject;
}

function cloneSnapshot(
  parts: PartInstance[],
  wires: WireInstance[],
  arduinoCode?: string,
  projectName?: string
): CircuitSnapshot {
  return {
    parts: parts.map((p) => ({ ...p, props: { ...p.props } })),
    wires: wires.map((w) => ({ ...w, from: { ...w.from }, to: { ...w.to } })),
    ...(arduinoCode !== undefined ? { arduinoCode } : {}),
    ...(projectName !== undefined ? { projectName } : {}),
  };
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

const savedInitial = typeof window !== 'undefined' ? loadProjectFromLocalStorage() : null;

export const useCircuitStore = create<CircuitStoreState>((set, get) => ({
  projectName: savedInitial?.projectName ?? 'My First Circuit',
  backdrop: savedInitial?.backdrop ?? 'sunset-clouds',
  parts: savedInitial?.parts ?? [],
  wires: savedInitial?.wires ?? [],
  arduinoCode: savedInitial?.arduinoCode ?? DEFAULT_ARDUINO_CODE,
  baudRate: 9600,
  selectedPartIds: [],
  selectedWireId: null,
  selectedWireIds: [],
  activeTool: 'select',
  wireColor: savedInitial?.wireColor ?? WIRE_COLORS[0].hex,
  wireSettings: savedInitial?.wireSettings ?? { ...DEFAULT_WIRE_SETTINGS },
  gridSnap: true,
  viewport: { x: 0, y: 0, zoom: 1 },
  isRunning: false,
  lastSavedAt: savedInitial?.savedAt ?? null,
  past: [],
  future: [],

  setProjectName: (projectName) => set({ projectName }),
  setBackdrop: (backdrop) => set({ backdrop }),
  setActiveTool: (activeTool) => set({ activeTool }),
  setWireColor: (wireColor) => set({ wireColor }),
  updateWireSettings: (patch) =>
    set((s) => ({
      wireSettings: sanitizeWireSettings({ ...s.wireSettings, ...patch }),
    })),
  resetWireSettings: () =>
    set({
      wireColor: WIRE_COLORS[0].hex,
      wireSettings: { ...DEFAULT_WIRE_SETTINGS },
    }),
  toggleGridSnap: () => set((s) => ({ gridSnap: !s.gridSnap })),

  setViewport: (updater) =>
    set((s) => ({
      viewport:
        typeof updater === 'function'
          ? updater(s.viewport)
          : { ...s.viewport, ...updater },
    })),

  resetViewport: () => set({ viewport: { x: 0, y: 0, zoom: 1 } }),

  setArduinoCode: (arduinoCode) => set({ arduinoCode }),
  setBaudRate: (baudRate) => set({ baudRate }),

  toggleRunning: (running) =>
    set((s) => ({ isRunning: typeof running === 'boolean' ? running : !s.isRunning })),

  selectPart: (instanceId, additive = false) =>
    set((s) => {
      if (!instanceId) {
        return { selectedPartIds: [], selectedWireIds: [], selectedWireId: null };
      }
      if (additive) {
        const exists = s.selectedPartIds.includes(instanceId);
        return {
          selectedPartIds: exists
            ? s.selectedPartIds.filter((id) => id !== instanceId)
            : [...s.selectedPartIds, instanceId],
        };
      }
      return { selectedPartIds: [instanceId], selectedWireIds: [], selectedWireId: null };
    }),

  selectWire: (wireId, additive = false) =>
    set((s) => {
      if (!wireId) {
        return { selectedWireIds: [], selectedWireId: null, selectedPartIds: [] };
      }
      if (additive) {
        const exists = s.selectedWireIds.includes(wireId);
        const nextWires = exists
          ? s.selectedWireIds.filter((id) => id !== wireId)
          : [...s.selectedWireIds, wireId];
        return {
          selectedWireIds: nextWires,
          selectedWireId: nextWires.length === 1 ? nextWires[0] : null,
        };
      }
      return { selectedWireIds: [wireId], selectedWireId: wireId, selectedPartIds: [] };
    }),

  selectAll: () =>
    set((s) => {
      const allWireIds = s.wires.map((w) => w.id);
      return {
        selectedPartIds: s.parts.map((p) => p.instanceId),
        selectedWireIds: allWireIds,
        selectedWireId: allWireIds.length === 1 ? allWireIds[0] : null,
      };
    }),

  clearSelection: () => set({ selectedPartIds: [], selectedWireIds: [], selectedWireId: null }),

  addPart: (partId, x, y) => {
    const def = getPartDefinition(partId);
    if (!def) return null;
    const { parts, wires, gridSnap, past } = get();
    const snappedX = snapToGrid(x - def.width / 2, gridSnap);
    const snappedY = snapToGrid(y - def.height / 2, gridSnap);
    const instanceId = makeId(partId);
    const nextPart: PartInstance = {
      instanceId,
      partId,
      x: snappedX,
      y: snappedY,
      rotation: 0,
      props: { ...def.defaultProps },
    };
    set({
      past: [...past.slice(-49), cloneSnapshot(parts, wires)],
      future: [],
      parts: [...parts, nextPart],
      selectedPartIds: [instanceId],
      selectedWireIds: [],
      selectedWireId: null,
    });
    useUiStore.getState().recordRecentPart(partId);
    return instanceId;
  },

  movePart: (instanceId, x, y, recordHistory = false, skipGridSnap = false) =>
    set((s) => {
      const nextX = snapToGrid(x, s.gridSnap && !skipGridSnap);
      const nextY = snapToGrid(y, s.gridSnap && !skipGridSnap);
      const past = recordHistory
        ? [...s.past.slice(-49), cloneSnapshot(s.parts, s.wires)]
        : s.past;
      return {
        past,
        future: recordHistory ? [] : s.future,
        parts: s.parts.map((p) =>
          p.instanceId === instanceId ? { ...p, x: nextX, y: nextY } : p
        ),
      };
    }),

  moveParts: (updates, recordHistory = false, skipGridSnap = false) =>
    set((s) => {
      if (updates.length === 0) return s;
      const updateMap = new Map(
        updates.map((u) => [
          u.instanceId,
          {
            x: snapToGrid(u.x, s.gridSnap && !skipGridSnap),
            y: snapToGrid(u.y, s.gridSnap && !skipGridSnap),
          },
        ])
      );
      const past = recordHistory
        ? [...s.past.slice(-49), cloneSnapshot(s.parts, s.wires)]
        : s.past;
      return {
        past,
        future: recordHistory ? [] : s.future,
        parts: s.parts.map((p) => {
          const nextPos = updateMap.get(p.instanceId);
          return nextPos ? { ...p, x: nextPos.x, y: nextPos.y } : p;
        }),
      };
    }),

  commitSnapshot: (snapshot) =>
    set((s) => ({
      past: [...s.past.slice(-49), snapshot],
      future: [],
    })),

  setBuilderFrame: (nextParts, nextWires, projectName, arduinoCode) =>
    set((s) => ({
      parts: nextParts.map((p) => ({ ...p, props: { ...p.props } })),
      wires: nextWires.map((w) => ({ ...w, from: { ...w.from }, to: { ...w.to } })),
      ...(projectName !== undefined ? { projectName } : {}),
      ...(arduinoCode !== undefined ? { arduinoCode } : {}),
      selectedPartIds: [],
      selectedWireIds: [],
      selectedWireId: null,
      isRunning: s.isRunning,
    })),

  finalizeBuilderHistory: (preBuildSnapshot) =>
    set((s) => ({
      past: [...s.past.slice(-49), preBuildSnapshot],
      future: [],
    })),

  rotateSelected: () =>
    set((s) => {
      if (s.selectedPartIds.length === 0) return s;
      const snapshot = cloneSnapshot(s.parts, s.wires);
      return {
        past: [...s.past.slice(-49), snapshot],
        future: [],
        parts: s.parts.map((p) =>
          s.selectedPartIds.includes(p.instanceId)
            ? { ...p, rotation: ((p.rotation + 90) % 360) as 0 | 90 | 180 | 270 }
            : p
        ),
      };
    }),

  updatePartProps: (instanceId, patch, recordHistory = true) =>
    set((s) => ({
      past: recordHistory
        ? [...s.past.slice(-49), cloneSnapshot(s.parts, s.wires)]
        : s.past,
      future: recordHistory ? [] : s.future,
      parts: s.parts.map((p) =>
        p.instanceId === instanceId
          ? { ...p, props: { ...p.props, ...patch } }
          : p
      ),
    })),

  deleteSelected: () =>
    set((s) => {
      const wireIdsToDelete = new Set(s.selectedWireIds);
      if (s.selectedWireId) wireIdsToDelete.add(s.selectedWireId);
      if (s.selectedPartIds.length === 0 && wireIdsToDelete.size === 0) return s;
      const snapshot = cloneSnapshot(s.parts, s.wires);
      const removedSet = new Set(s.selectedPartIds);
      return {
        past: [...s.past.slice(-49), snapshot],
        future: [],
        parts: s.parts.filter((p) => !removedSet.has(p.instanceId)),
        wires: s.wires.filter(
          (w) =>
            !wireIdsToDelete.has(w.id) &&
            !removedSet.has(w.from.partInstanceId) &&
            !removedSet.has(w.to.partInstanceId)
        ),
        selectedPartIds: [],
        selectedWireIds: [],
        selectedWireId: null,
      };
    }),

  addWire: (from, to, color) => {
    if (from.partInstanceId === to.partInstanceId && from.pinId === to.pinId) {
      return null;
    }
    const { wires, parts, wireColor, past } = get();
    const duplicate = wires.some(
      (w) =>
        (w.from.partInstanceId === from.partInstanceId &&
          w.from.pinId === from.pinId &&
          w.to.partInstanceId === to.partInstanceId &&
          w.to.pinId === to.pinId) ||
        (w.from.partInstanceId === to.partInstanceId &&
          w.from.pinId === to.pinId &&
          w.to.partInstanceId === from.partInstanceId &&
          w.to.pinId === from.pinId)
    );
    if (duplicate) return null;

    const id = makeId('wire');
    const newWire: WireInstance = {
      id,
      from,
      to,
      color: color ?? wireColor,
    };
    set({
      past: [...past.slice(-49), cloneSnapshot(parts, wires)],
      future: [],
      wires: [...wires, newWire],
      selectedWireId: id,
      selectedWireIds: [id],
      selectedPartIds: [],
    });
    return id;
  },

  setWireInstanceColor: (wireId, color) =>
    set((s) => ({
      past: [...s.past.slice(-49), cloneSnapshot(s.parts, s.wires)],
      future: [],
      wires: s.wires.map((w) => (w.id === wireId ? { ...w, color } : w)),
    })),

  setWiresColor: (wireIds, color) =>
    set((s) => {
      if (wireIds.length === 0) return s;
      const targetSet = new Set(wireIds);
      return {
        past: [...s.past.slice(-49), cloneSnapshot(s.parts, s.wires)],
        future: [],
        wires: s.wires.map((w) => (targetSet.has(w.id) ? { ...w, color } : w)),
      };
    }),

  setWireRouteOffset: (wireId, routeOffset, recordHistory = false) =>
    set((s) => ({
      ...(recordHistory
        ? { past: [...s.past.slice(-49), cloneSnapshot(s.parts, s.wires)], future: [] }
        : {}),
      wires: s.wires.map((w) =>
        w.id === wireId ? { ...w, routeOffset: Math.max(-180, Math.min(180, routeOffset)) } : w
      ),
    })),

  setMarqueeSelection: (partIds, wireIds, additive = false) =>
    set((s) => {
      const nextParts = additive
        ? Array.from(new Set([...s.selectedPartIds, ...partIds]))
        : Array.from(new Set(partIds));
      const nextWires = additive
        ? Array.from(new Set([...s.selectedWireIds, ...wireIds]))
        : Array.from(new Set(wireIds));
      return {
        selectedPartIds: nextParts,
        selectedWireIds: nextWires,
        selectedWireId: nextWires.length === 1 && nextParts.length === 0 ? nextWires[0] : null,
      };
    }),

  setWireLabel: (wireId, label) =>
    set((s) => ({
      past: [...s.past.slice(-49), cloneSnapshot(s.parts, s.wires)],
      future: [],
      wires: s.wires.map((w) =>
        w.id === wireId ? { ...w, label: label.trim() ? label : undefined } : w
      ),
    })),

  deleteWire: (wireId) =>
    set((s) => {
      const nextWireIds = s.selectedWireIds.filter((id) => id !== wireId);
      return {
        past: [...s.past.slice(-49), cloneSnapshot(s.parts, s.wires)],
        future: [],
        wires: s.wires.filter((w) => w.id !== wireId),
        selectedWireIds: nextWireIds,
        selectedWireId: nextWireIds.length === 1 ? nextWireIds[0] : s.selectedWireId === wireId ? null : s.selectedWireId,
      };
    }),

  applyTidySnapshot: (nextParts, nextWires) =>
    set((s) => ({
      past: [...s.past.slice(-49), cloneSnapshot(s.parts, s.wires)],
      future: [],
      parts: nextParts.map((p) => ({ ...p, props: { ...p.props } })),
      wires: nextWires.map((w) => ({ ...w, from: { ...w.from }, to: { ...w.to } })),
    })),

  undo: () =>
    set((s) => {
      if (s.past.length === 0) return s;
      const previous = s.past[s.past.length - 1];
      const includeMeta =
        previous.arduinoCode !== undefined || previous.projectName !== undefined;
      const current = cloneSnapshot(
        s.parts,
        s.wires,
        includeMeta ? s.arduinoCode : undefined,
        includeMeta ? s.projectName : undefined
      );
      return {
        past: s.past.slice(0, -1),
        future: [current, ...s.future.slice(0, 49)],
        parts: previous.parts,
        wires: previous.wires,
        ...(previous.arduinoCode !== undefined ? { arduinoCode: previous.arduinoCode } : {}),
        ...(previous.projectName !== undefined ? { projectName: previous.projectName } : {}),
        selectedPartIds: [],
        selectedWireIds: [],
        selectedWireId: null,
      };
    }),

  redo: () =>
    set((s) => {
      if (s.future.length === 0) return s;
      const next = s.future[0];
      const includeMeta =
        next.arduinoCode !== undefined || next.projectName !== undefined;
      const current = cloneSnapshot(
        s.parts,
        s.wires,
        includeMeta ? s.arduinoCode : undefined,
        includeMeta ? s.projectName : undefined
      );
      return {
        past: [...s.past.slice(-49), current],
        future: s.future.slice(1),
        parts: next.parts,
        wires: next.wires,
        ...(next.arduinoCode !== undefined ? { arduinoCode: next.arduinoCode } : {}),
        ...(next.projectName !== undefined ? { projectName: next.projectName } : {}),
        selectedPartIds: [],
        selectedWireIds: [],
        selectedWireId: null,
      };
    }),

  loadProject: (project, clearHistory = false) =>
    set((s) => {
      const partIdMap = new Map(project.parts.map((p) => [p.instanceId, p.partId]));
      const normalizedWires = project.wires.map((w) => ({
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
        projectName: project.projectName,
        backdrop: project.backdrop,
        parts: project.parts,
        wires: normalizedWires,
        arduinoCode: project.arduinoCode,
        wireSettings: sanitizeWireSettings(project.wireSettings),
        wireColor: project.wireColor ?? WIRE_COLORS[0].hex,
        selectedPartIds: [],
        selectedWireIds: [],
        selectedWireId: null,
        isRunning: false,
        past: clearHistory ? [] : [...s.past.slice(-49), cloneSnapshot(s.parts, s.wires)],
        future: [],
      };
    }),

  newProject: () =>
    set((s) => ({
      projectName: 'Untitled Circuit',
      parts: [],
      wires: [],
      wireSettings: { ...DEFAULT_WIRE_SETTINGS },
      wireColor: WIRE_COLORS[0].hex,
      selectedPartIds: [],
      selectedWireIds: [],
      selectedWireId: null,
      isRunning: false,
      past: [...s.past.slice(-49), cloneSnapshot(s.parts, s.wires)],
      future: [],
    })),

  toSerializedProject: () => {
    const s = get();
    return {
      version: 1,
      projectName: s.projectName,
      backdrop: s.backdrop,
      parts: s.parts,
      wires: s.wires,
      arduinoCode: s.arduinoCode,
      wireSettings: s.wireSettings,
      wireColor: s.wireColor,
      savedAt: new Date().toISOString(),
    };
  },
}));

// Debounced autosave subscriber
let autosaveTimer: ReturnType<typeof setTimeout> | null = null;
if (typeof window !== 'undefined') {
  useCircuitStore.subscribe((state, prev) => {
    if (
      state.parts !== prev.parts ||
      state.wires !== prev.wires ||
      state.projectName !== prev.projectName ||
      state.backdrop !== prev.backdrop ||
      state.arduinoCode !== prev.arduinoCode ||
      state.wireSettings !== prev.wireSettings ||
      state.wireColor !== prev.wireColor
    ) {
      if (autosaveTimer) clearTimeout(autosaveTimer);
      autosaveTimer = setTimeout(() => {
        const snapshot = state.toSerializedProject();
        saveProjectToLocalStorage(snapshot);
        useCircuitStore.setState({ lastSavedAt: snapshot.savedAt });
      }, 450);
    }
  });
}
