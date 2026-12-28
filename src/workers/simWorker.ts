import '@/parts';
import { solveCircuitDC } from '@/engine/mnaSolver';
import { runSmartChecker } from '@/checker/runner';
import { SimulationSnapshot } from '@/engine/types';
import { Diagnostic, PartInstance, WireInstance } from '@/parts/types';

export interface SimWorkerRequest {
  requestId: number;
  parts: PartInstance[];
  wires: WireInstance[];
  simTimeSec: number;
  isRunning: boolean;
  partInternalStates?: Record<string, Record<string, unknown>>;
  realWorldMode?: boolean;
}

export interface SimWorkerResponse {
  requestId: number;
  snapshot: SimulationSnapshot;
  diagnostics: Diagnostic[];
}

self.onmessage = (event: MessageEvent<SimWorkerRequest>) => {
  const { requestId, parts, wires, simTimeSec, isRunning, partInternalStates, realWorldMode } =
    event.data;
  const snapshot = solveCircuitDC(
    parts,
    wires,
    simTimeSec,
    isRunning,
    partInternalStates,
    Boolean(realWorldMode)
  );
  const diagnostics = runSmartChecker(parts, wires, snapshot);
  const response: SimWorkerResponse = { requestId, snapshot, diagnostics };
  self.postMessage(response);
};
