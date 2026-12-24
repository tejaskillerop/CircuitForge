import { solveCircuitDC } from '@/engine/mnaSolver';
import { SimulationSnapshot } from '@/engine/types';
import { PartInstance, WireInstance } from '@/parts/types';
import type { SimWorkerRequest, SimWorkerResponse } from './simWorker';

let workerInstance: Worker | null = null;
let workerFailed = false;
let nextRequestId = 1;
const pending = new Map<number, (snap: SimulationSnapshot) => void>();

function getWorker(): Worker | null {
  if (workerFailed || typeof Worker === 'undefined') return null;
  if (!workerInstance) {
    try {
      workerInstance = new Worker(new URL('./simWorker.ts', import.meta.url), {
        type: 'module',
      });
      workerInstance.onmessage = (event: MessageEvent<SimWorkerResponse>) => {
        const resolve = pending.get(event.data.requestId);
        if (resolve) {
          pending.delete(event.data.requestId);
          resolve(event.data.snapshot);
        }
      };
      workerInstance.onerror = () => {
        workerFailed = true;
        workerInstance?.terminate();
        workerInstance = null;
        pending.clear();
      };
    } catch {
      workerFailed = true;
      return null;
    }
  }
  return workerInstance;
}

/**
 * Solves the DC circuit inside a Web Worker when available so the UI stays 60fps,
 * falling back cleanly to synchronous MNA in tests or restricted environments.
 */
export function solveCircuitInWorker(
  parts: PartInstance[],
  wires: WireInstance[],
  options: {
    simTimeSec: number;
    isRunning: boolean;
    partInternalStates?: Record<string, Record<string, unknown>>;
  }
): Promise<SimulationSnapshot> {
  const worker = getWorker();
  if (!worker) {
    return Promise.resolve(
      solveCircuitDC(
        parts,
        wires,
        options.simTimeSec,
        options.isRunning,
        options.partInternalStates
      )
    );
  }
  const requestId = nextRequestId++;
  return new Promise((resolve) => {
    pending.set(requestId, resolve);
    const payload: SimWorkerRequest = {
      requestId,
      parts,
      wires,
      simTimeSec: options.simTimeSec,
      isRunning: options.isRunning,
      partInternalStates: options.partInternalStates,
    };
    worker.postMessage(payload);
  });
}
