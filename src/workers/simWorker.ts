import '@/parts';
import { solveCircuitDC } from '@/engine/mnaSolver';
import { SimulationSnapshot } from '@/engine/types';
import { PartInstance, WireInstance } from '@/parts/types';

export interface SimWorkerRequest {
  requestId: number;
  parts: PartInstance[];
  wires: WireInstance[];
  simTimeSec: number;
  isRunning: boolean;
  partInternalStates?: Record<string, Record<string, unknown>>;
}

export interface SimWorkerResponse {
  requestId: number;
  snapshot: SimulationSnapshot;
}

self.onmessage = (event: MessageEvent<SimWorkerRequest>) => {
  const { requestId, parts, wires, simTimeSec, isRunning, partInternalStates } = event.data;
  const snapshot = solveCircuitDC(
    parts,
    wires,
    simTimeSec,
    isRunning,
    partInternalStates
  );
  const response: SimWorkerResponse = { requestId, snapshot };
  self.postMessage(response);
};
