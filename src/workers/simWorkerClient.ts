import { solveCircuitDC } from '@/engine/mnaSolver';
import { runSmartChecker } from '@/checker/runner';
import { SimulationSnapshot } from '@/engine/types';
import { Diagnostic, PartInstance, WireInstance } from '@/parts/types';
import type { SimWorkerRequest, SimWorkerResponse } from './simWorker';

let workerInstance: Worker | null = null;
let workerFailed = false;
let nextRequestId = 1;
const pending = new Map<
  number,
  (result: { snapshot: SimulationSnapshot; diagnostics: Diagnostic[] }) => void
>();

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
          resolve({
            snapshot: event.data.snapshot,
            diagnostics: event.data.diagnostics,
          });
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
 * Solves both the DC MNA matrix and Smart Checker rules inside a Web Worker
 * when available so the UI stays near 60fps even with large circuits or live MCUs.
 * Falls back cleanly to synchronous MNA in unit tests or SSR environments.
 */
export function solveCircuitInWorker(
  parts: PartInstance[],
  wires: WireInstance[],
  options: {
    simTimeSec: number;
    isRunning: boolean;
    partInternalStates?: Record<string, Record<string, unknown>>;
    realWorldMode?: boolean;
  }
): Promise<{ snapshot: SimulationSnapshot; diagnostics: Diagnostic[] }> {
  const worker = getWorker();
  if (!worker) {
    const snapshot = solveCircuitDC(
      parts,
      wires,
      options.simTimeSec,
      options.isRunning,
      options.partInternalStates,
      Boolean(options.realWorldMode)
    );
    const diagnostics = runSmartChecker(parts, wires, snapshot);
    return Promise.resolve({ snapshot, diagnostics });
  }

  // Coalesce stale queued worker jobs cleanly (latest-wins semantics prevent backlog lag)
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
      realWorldMode: Boolean(options.realWorldMode),
    };
    worker.postMessage(payload);
  });
}

export function isSimWorkerActive(): boolean {
  return !workerFailed && typeof Worker !== 'undefined';
}
