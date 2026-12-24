import { CircuitNetInfo, PartRuntimeState } from '@/parts/types';

export interface WireRuntimeMetrics {
  voltage: number;
  current: number;
  fromPinToPin: boolean;
}

export interface SimulationSnapshot {
  converged: boolean;
  singularMatrix: boolean;
  errorReason?: string;
  netInfo: CircuitNetInfo;
  nodeVoltages: Record<string, number>;
  partStates: Record<string, PartRuntimeState>;
  wireMetrics: Record<string, WireRuntimeMetrics>;
}

export const EMPTY_RUNTIME_STATE: PartRuntimeState = {
  pinVoltages: {},
  pinCurrents: {},
  powerWatts: 0,
  simTimeSec: 0,
};
