import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';
import { getPartDefinition } from '@/parts/registry';
import { Diagnostic, PartCategory, WireEndpoint } from '@/parts/types';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';

export interface MentorPinTelemetry {
  readonly id: string;
  readonly name: string;
  readonly electricalType: string;
  readonly voltageV: number;
  readonly currentMa: number;
}

export interface MentorPartState {
  readonly instanceId: string;
  readonly partId: string;
  readonly name: string;
  readonly category: PartCategory | 'unknown';
  readonly x: number;
  readonly y: number;
  readonly rotation: 0 | 90 | 180 | 270;
  readonly props: Readonly<Record<string, unknown>>;
  readonly powerMw: number;
  readonly liveReading: string | null;
  readonly pins: readonly MentorPinTelemetry[];
}

export interface MentorWireState {
  readonly id: string;
  readonly from: Readonly<WireEndpoint>;
  readonly to: Readonly<WireEndpoint>;
  readonly color: string;
  readonly voltageV: number;
  readonly currentMa: number;
}

export interface MentorCircuitSnapshot {
  readonly schemaVersion: '1.0';
  readonly capturedAt: string;
  readonly projectName: string;
  readonly isRunning: boolean;
  readonly simTimeMs: number;
  readonly parts: readonly MentorPartState[];
  readonly wires: readonly MentorWireState[];
  readonly checker: {
    readonly errorCount: number;
    readonly warningCount: number;
    readonly diagnostics: readonly Diagnostic[];
  };
  readonly arduino: {
    readonly hasUno: boolean;
    readonly code: string;
    readonly compiledOk: boolean;
    readonly compileMessage: string | null;
    readonly baudRate: number;
    readonly serialOutput: string;
    readonly serialLines: readonly string[];
  };
}

function deepFreeze<T>(obj: T): Readonly<T> {
  if (obj === null || typeof obj !== 'object') return obj;
  Object.freeze(obj);
  for (const key of Object.keys(obj as Record<string, unknown>)) {
    const val = (obj as Record<string, unknown>)[key];
    if (val !== null && typeof val === 'object' && !Object.isFrozen(val)) {
      deepFreeze(val);
    }
  }
  return obj;
}

/**
 * Returns a deeply frozen, read-only snapshot of the complete CircuitForge state:
 * parts, values, wires, live voltages & currents, Smart Checker warnings, sketch code, and Serial output.
 */
export function getCircuitMentorSnapshot(): Readonly<MentorCircuitSnapshot> {
  const circuit = useCircuitStore.getState();
  const sim = useSimulationStore.getState();

  const parts: MentorPartState[] = circuit.parts.map((part) => {
    const def = getPartDefinition(part.partId);
    const runtime = sim.snapshot?.partStates[part.instanceId];
    const liveReading = runtime && def?.getLiveReading
      ? def.getLiveReading(runtime, part.props)?.label ?? null
      : null;

    const pins: MentorPinTelemetry[] = (def?.pins ?? []).map((pin) => ({
      id: pin.id,
      name: pin.name,
      electricalType: pin.electricalType,
      voltageV: Number((runtime?.pinVoltages[pin.id] ?? 0).toFixed(3)),
      currentMa: Number(((runtime?.pinCurrents[pin.id] ?? 0) * 1000).toFixed(3)),
    }));

    return {
      instanceId: part.instanceId,
      partId: part.partId,
      name: def?.name ?? part.partId,
      category: def?.category ?? 'unknown',
      x: part.x,
      y: part.y,
      rotation: part.rotation,
      props: { ...part.props },
      powerMw: Number(((runtime?.powerWatts ?? 0) * 1000).toFixed(2)),
      liveReading:
        liveReading ??
        (runtime
          ? `${formatVoltage(pins[0]?.voltageV ?? 0)} • ${formatCurrent((pins[0]?.currentMa ?? 0) / 1000)}`
          : null),
      pins,
    };
  });

  const wires: MentorWireState[] = circuit.wires.map((w) => {
    const wm = sim.snapshot?.wireMetrics[w.id];
    return {
      id: w.id,
      from: { ...w.from },
      to: { ...w.to },
      color: w.color,
      voltageV: Number((wm?.voltage ?? 0).toFixed(3)),
      currentMa: Number(((wm?.current ?? 0) * 1000).toFixed(3)),
    };
  });

  const diagnostics = sim.diagnostics.map((d) => ({
    ...d,
    partInstanceIds: [...d.partInstanceIds],
    pinRefs: d.pinRefs.map((p) => ({ ...p })),
    wireIds: [...d.wireIds],
  }));

  const serialLines = sim.serialOutput
    ? sim.serialOutput.replace(/\r/g, '').split('\n').filter((l, idx, arr) => idx < arr.length - 1 || l !== '')
    : [];

  return deepFreeze<MentorCircuitSnapshot>({
    schemaVersion: '1.0',
    capturedAt: new Date().toISOString(),
    projectName: circuit.projectName,
    isRunning: circuit.isRunning,
    simTimeMs: Math.round(sim.simTimeMs),
    parts,
    wires,
    checker: {
      errorCount: diagnostics.filter((d) => d.severity === 'error').length,
      warningCount: diagnostics.filter((d) => d.severity === 'warning').length,
      diagnostics,
    },
    arduino: {
      hasUno: circuit.parts.some((p) => p.partId === 'arduino-uno'),
      code: circuit.arduinoCode,
      compiledOk: sim.compileStatus?.ok ?? true,
      compileMessage: sim.compileStatus?.message ?? null,
      baudRate: circuit.baudRate,
      serialOutput: sim.serialOutput,
      serialLines,
    },
  });
}

export function subscribeMentorSnapshot(
  listener: (snapshot: Readonly<MentorCircuitSnapshot>) => void
): () => void {
  const unsubCircuit = useCircuitStore.subscribe((state, prev) => {
    if (
      state.parts === prev.parts &&
      state.wires === prev.wires &&
      state.isRunning === prev.isRunning &&
      state.baudRate === prev.baudRate &&
      state.projectName === prev.projectName &&
      state.arduinoCode === prev.arduinoCode
    ) {
      return;
    }
    listener(getCircuitMentorSnapshot());
  });
  const unsubSim = useSimulationStore.subscribe(() => listener(getCircuitMentorSnapshot()));
  return () => {
    unsubCircuit();
    unsubSim();
  };
}

declare global {
  interface Window {
    __CIRCUITFORGE_MENTOR__?: Readonly<{
      getSnapshot: typeof getCircuitMentorSnapshot;
      subscribe: typeof subscribeMentorSnapshot;
    }>;
  }
}

if (typeof window !== 'undefined') {
  window.__CIRCUITFORGE_MENTOR__ = Object.freeze({
    getSnapshot: getCircuitMentorSnapshot,
    subscribe: subscribeMentorSnapshot,
  });
}
