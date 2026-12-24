import { create } from 'zustand';
import { solveCircuitDC } from '@/engine/mnaSolver';
import { solveCircuitInWorker } from '@/workers/simWorkerClient';
import { SimulationSnapshot } from '@/engine/types';
import { compileArduinoSketch } from '@/engine/arduinoCompiler';
import { ARDUINO_PIN_MAP, AvrRunner, UnoPinElectricalState } from '@/engine/avrRunner';
import { runSmartChecker } from '@/checker/runner';
import { Diagnostic, WireEndpoint } from '@/parts/types';
import { useCircuitStore } from './useCircuitStore';

export interface MentorCanvasHighlight {
  partInstanceIds: string[];
  pinRefs: WireEndpoint[];
  wireIds?: string[];
}

export interface CompileStatus {
  ok: boolean;
  message: string;
  errorLine?: number;
  programSizeWords?: number;
}

interface SimulationStoreState {
  snapshot: SimulationSnapshot | null;
  diagnostics: Diagnostic[];
  highlightedDiagnosticId: string | null;
  mentorHighlight: MentorCanvasHighlight | null;
  serialOutput: string;
  compileStatus: CompileStatus | null;
  simTimeMs: number;
  isCodeDrawerOpen: boolean;
  isSerialOpen: boolean;
  isMentorOpen: boolean;

  recompute: () => void;
  setHighlightedDiagnostic: (id: string | null) => void;
  setMentorHighlight: (highlight: MentorCanvasHighlight | null) => void;
  setCodeDrawerOpen: (open: boolean) => void;
  setSerialOpen: (open: boolean) => void;
  setMentorOpen: (open: boolean) => void;
  clearSerial: () => void;
  compileAndUpload: (autoRun?: boolean) => boolean;
}

let activeRunner: AvrRunner | null = null;
let compiledProgMem: Uint16Array | null = null;
let compiledSource = '';
let rafHandle: number | null = null;
let lastFrameTime = 0;

const MCU_BOARD_IDS = new Set([
  'arduino-uno',
  'esp32-devkit',
  'esp8266-nodemcu',
  'raspberry-pi-pico',
]);

function findActiveMcuBoard(parts: Array<{ instanceId: string; partId: string }>) {
  return parts.find((p) => MCU_BOARD_IDS.has(p.partId));
}

function readAllUnoPins(runner: AvrRunner): Record<string, UnoPinElectricalState> {
  const pins: Record<string, UnoPinElectricalState> = {};
  for (const pinId of Object.keys(ARDUINO_PIN_MAP)) {
    pins[pinId] = runner.getPinState(pinId);
  }
  return pins;
}

function buildPartInternalStates(): Record<string, Record<string, unknown>> | undefined {
  const { parts, isRunning } = useCircuitStore.getState();
  if (!isRunning || !activeRunner) return undefined;
  const mcu = findActiveMcuBoard(parts);
  if (!mcu) return undefined;
  return {
    [mcu.instanceId]: {
      unoPins: readAllUnoPins(activeRunner),
    },
  };
}

function syncExternalVoltagesToAvr(snapshot: SimulationSnapshot): void {
  if (!activeRunner) return;
  const { parts } = useCircuitStore.getState();
  const mcu = findActiveMcuBoard(parts);
  if (!mcu) return;
  const state = snapshot.partStates[mcu.instanceId];
  if (!state) return;

  for (const pinId of Object.keys(ARDUINO_PIN_MAP)) {
    const v = state.pinVoltages[pinId];
    if (v !== undefined) {
      activeRunner.setExternalPinVoltage(pinId, v);
    }
  }
}

function stopLoop(): void {
  if (rafHandle !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(rafHandle);
    rafHandle = null;
  }
  lastFrameTime = 0;
}

function startRunnerIfNeeded(forceReset = false): boolean {
  const { parts, arduinoCode, isRunning } = useCircuitStore.getState();
  const mcu = findActiveMcuBoard(parts);
  if (!mcu) {
    activeRunner = null;
    stopLoop();
    return true;
  }

  if (forceReset || !compiledProgMem || compiledSource !== arduinoCode) {
    const res = compileArduinoSketch(arduinoCode);
    if (!res.ok || !res.progMem) {
      useSimulationStore.setState({
        compileStatus: {
          ok: false,
          message: res.error ?? 'Compilation failed.',
          errorLine: res.errorLine,
        },
      });
      activeRunner = null;
      stopLoop();
      return false;
    }
    const boardTag =
      mcu.partId === 'esp32-devkit'
        ? 'ESP32 DevKit (3.3V simplified behavioral model)'
        : mcu.partId === 'esp8266-nodemcu'
        ? 'ESP8266 NodeMCU (3.3V simplified behavioral model)'
        : mcu.partId === 'raspberry-pi-pico'
        ? 'Raspberry Pi Pico (3.3V simplified behavioral model)'
        : 'Arduino Uno';
    compiledProgMem = res.progMem;
    compiledSource = arduinoCode;
    useSimulationStore.setState({
      compileStatus: {
        ok: true,
        message: `Running on ${boardTag} (${res.programSizeWords} words)`,
        programSizeWords: res.programSizeWords,
      },
    });
  }

  if (isRunning && (forceReset || !activeRunner)) {
    activeRunner = new AvrRunner(compiledProgMem);
    useSimulationStore.setState({ serialOutput: '', simTimeMs: 0 });
    // Run an initial 20ms burst so setup() (pinMode, Serial.begin, Serial.println) executes right away
    activeRunner.stepMs(20);
    useSimulationStore.setState({ serialOutput: activeRunner.getSerialOutput() });
  }

  if (isRunning && activeRunner && rafHandle === null && typeof requestAnimationFrame === 'function') {
    lastFrameTime = performance.now();
    const tick = (now: number) => {
      const state = useCircuitStore.getState();
      if (!state.isRunning || !activeRunner) {
        rafHandle = null;
        return;
      }
      const dtMs = Math.min(25, Math.max(4, now - lastFrameTime));
      lastFrameTime = now;

      activeRunner.stepMs(dtMs);
      const nextSimTimeMs = useSimulationStore.getState().simTimeMs + dtMs;
      const internal = buildPartInternalStates();
      const snapshot = solveCircuitDC(
        state.parts,
        state.wires,
        nextSimTimeMs / 1000,
        true,
        internal
      );
      syncExternalVoltagesToAvr(snapshot);
      const diagnostics = runSmartChecker(state.parts, state.wires, snapshot);

      useSimulationStore.setState({
        snapshot,
        diagnostics,
        simTimeMs: nextSimTimeMs,
        serialOutput: activeRunner.getSerialOutput(),
      });

      rafHandle = requestAnimationFrame(tick);
    };
    rafHandle = requestAnimationFrame(tick);
  }

  return true;
}

export const useSimulationStore = create<SimulationStoreState>((set) => ({
  snapshot: null,
  diagnostics: [],
  highlightedDiagnosticId: null,
  mentorHighlight: null,
  serialOutput: '',
  compileStatus: null,
  simTimeMs: 0,
  isCodeDrawerOpen: false,
  isSerialOpen: false,
  isMentorOpen: false,

  recompute: () => {
    const { parts, wires, isRunning } = useCircuitStore.getState();
    const internal = buildPartInternalStates();
    const simTimeSec = useSimulationStore.getState().simTimeMs / 1000;

    if (
      typeof Worker !== 'undefined' &&
      (parts.length > 20 || wires.length > 35)
    ) {
      void solveCircuitInWorker(parts, wires, {
        simTimeSec,
        isRunning,
        partInternalStates: internal,
      }).then((snapshot) => {
        if (isRunning && activeRunner) {
          syncExternalVoltagesToAvr(snapshot);
        }
        const diagnostics = runSmartChecker(parts, wires, snapshot);
        set({ snapshot, diagnostics });
      });
      return;
    }

    const snapshot = solveCircuitDC(
      parts,
      wires,
      simTimeSec,
      isRunning,
      internal
    );
    if (isRunning && activeRunner) {
      syncExternalVoltagesToAvr(snapshot);
    }
    const diagnostics = runSmartChecker(parts, wires, snapshot);
    set({ snapshot, diagnostics });
  },

  setHighlightedDiagnostic: (highlightedDiagnosticId) => set({ highlightedDiagnosticId }),
  setMentorHighlight: (mentorHighlight) => set({ mentorHighlight }),
  setCodeDrawerOpen: (isCodeDrawerOpen) => set({ isCodeDrawerOpen }),
  setSerialOpen: (isSerialOpen) => set({ isSerialOpen }),
  setMentorOpen: (isMentorOpen) => set({ isMentorOpen }),

  clearSerial: () => {
    activeRunner?.clearSerial();
    set({ serialOutput: '' });
  },

  compileAndUpload: (autoRun = false) => {
    const { arduinoCode, toggleRunning } = useCircuitStore.getState();
    const res = compileArduinoSketch(arduinoCode);
    if (!res.ok || !res.progMem) {
      set({
        compileStatus: {
          ok: false,
          message: res.error ?? 'Compilation failed.',
          errorLine: res.errorLine,
        },
      });
      return false;
    }

    const activeMcu = findActiveMcuBoard(useCircuitStore.getState().parts);
    const boardLabel =
      activeMcu?.partId === 'esp32-devkit'
        ? 'ESP32 DevKit (3.3V behavioral model)'
        : activeMcu?.partId === 'esp8266-nodemcu'
        ? 'ESP8266 NodeMCU (3.3V behavioral model)'
        : activeMcu?.partId === 'raspberry-pi-pico'
        ? 'Raspberry Pi Pico (3.3V behavioral model)'
        : 'Arduino Uno';
    compiledProgMem = res.progMem;
    compiledSource = arduinoCode;
    set({
      compileStatus: {
        ok: true,
        message: `Uploaded to ${boardLabel} (${res.programSizeWords} words)`,
        programSizeWords: res.programSizeWords,
      },
    });

    if (autoRun && !useCircuitStore.getState().isRunning) {
      toggleRunning(true);
      if (typeof window === 'undefined') {
        startRunnerIfNeeded(true);
        useSimulationStore.getState().recompute();
      }
    } else if (useCircuitStore.getState().isRunning) {
      stopLoop();
      activeRunner = null;
      startRunnerIfNeeded(true);
      useSimulationStore.getState().recompute();
    }
    return true;
  },
}));

if (typeof window !== 'undefined') {
  useSimulationStore.getState().recompute();

  useCircuitStore.subscribe((state, prev) => {
    if (state.isRunning !== prev.isRunning) {
      if (state.isRunning) {
        startRunnerIfNeeded(true);
      } else {
        stopLoop();
        activeRunner = null;
        useSimulationStore.setState({ simTimeMs: 0 });
      }
      useSimulationStore.getState().recompute();
      return;
    }

    if (state.parts !== prev.parts || state.wires !== prev.wires) {
      if (state.isRunning && !activeRunner && findActiveMcuBoard(state.parts)) {
        startRunnerIfNeeded(true);
      }
      useSimulationStore.getState().recompute();
    }
  });
}
