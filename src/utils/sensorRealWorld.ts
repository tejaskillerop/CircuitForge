import { PartDefinition, PartInstance } from '@/parts/types';

export interface SensorNoiseSpec {
  /** High-frequency measurement noise amplitude (±). */
  noiseAmp: number;
  /** Slow thermal / baseline drift amplitude (±). */
  driftAmp: number;
  /** Rounding precision after applying noise + drift. */
  decimals: number;
  /** Proportional fraction (e.g. 0.03 = ±3% of value) for wide-range lux/resistance quantities. */
  relativeFrac?: number;
}

export const SENSOR_NOISE_SPECS: Record<string, SensorNoiseSpec> = {
  temperatureC: { noiseAmp: 0.35, driftAmp: 0.25, decimals: 2 },
  tempC: { noiseAmp: 0.35, driftAmp: 0.25, decimals: 2 },
  hotSpotC: { noiseAmp: 0.6, driftAmp: 0.4, decimals: 1 },
  humidityPct: { noiseAmp: 1.8, driftAmp: 1.2, decimals: 1 },
  lightLevelPct: { noiseAmp: 2.2, driftAmp: 1.5, decimals: 1 },
  lux: { noiseAmp: 5, driftAmp: 3, decimals: 0, relativeFrac: 0.035 },
  distanceCm: { noiseAmp: 0.9, driftAmp: 0.4, decimals: 1 },
  distanceMm: { noiseAmp: 8, driftAmp: 4, decimals: 0 },
  distanceM: { noiseAmp: 0.02, driftAmp: 0.01, decimals: 2 },
  pressureHpa: { noiseAmp: 0.7, driftAmp: 0.5, decimals: 1 },
  forceGrams: { noiseAmp: 8, driftAmp: 4, decimals: 0 },
  gasPpm: { noiseAmp: 14, driftAmp: 18, decimals: 0 },
  eco2Ppm: { noiseAmp: 20, driftAmp: 25, decimals: 0 },
  soundDb: { noiseAmp: 2.5, driftAmp: 1.0, decimals: 1 },
  moisturePct: { noiseAmp: 1.8, driftAmp: 1.2, decimals: 1 },
  motionPct: { noiseAmp: 3.0, driftAmp: 1.5, decimals: 0 },
  pitchDeg: { noiseAmp: 1.4, driftAmp: 0.8, decimals: 1 },
  accelG: { noiseAmp: 0.08, driftAmp: 0.04, decimals: 2 },
  headingDeg: { noiseAmp: 1.8, driftAmp: 1.0, decimals: 1 },
  angleDeg: { noiseAmp: 1.2, driftAmp: 0.5, decimals: 1 },
  sensedCurrentA: { noiseAmp: 0.045, driftAmp: 0.025, decimals: 3 },
  simulatedAmps: { noiseAmp: 0.18, driftAmp: 0.08, decimals: 2 },
  loadCurrentMa: { noiseAmp: 6, driftAmp: 4, decimals: 1 },
};

export const SENSOR_PROPERTY_KEYS = new Set(Object.keys(SENSOR_NOISE_SPECS));

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/**
 * Applies bounded datasheet-realistic jitter and slow baseline drift when
 * `realWorldMode` is enabled. Leaves ideal sensor values completely unchanged when off.
 */
export function applyRealWorldSensorProps<T extends Record<string, unknown>>(
  part: PartInstance<T>,
  def: PartDefinition | undefined,
  simTimeSec: number,
  realWorldMode: boolean
): PartInstance<T> {
  if (!realWorldMode || !def) return part;

  let dirty = false;
  const nextProps: Record<string, unknown> = { ...part.props };

  for (const field of def.propertySchema) {
    if (field.type !== 'number') continue;
    const spec = SENSOR_NOISE_SPECS[field.key];
    if (!spec) continue;

    const baseVal = Number(part.props[field.key] ?? def.defaultProps[field.key]);
    if (!Number.isFinite(baseVal)) continue;

    const seed = hashSeed(`${part.instanceId}:${field.key}`);
    const phase = seed * Math.PI * 2 + 0.45;
    // Fast measurement noise + slower baseline drift over simTimeSec
    const fastWave =
      Math.sin(simTimeSec * 7.3 + phase) * 0.65 +
      Math.cos(simTimeSec * 19.1 + phase * 1.7) * 0.35;
    const slowDrift = Math.sin(simTimeSec * 0.45 + phase * 2.3);

    const effectiveNoiseAmp = spec.relativeFrac
      ? Math.max(spec.noiseAmp, Math.abs(baseVal) * spec.relativeFrac)
      : spec.noiseAmp;
    const effectiveDriftAmp = spec.relativeFrac
      ? Math.max(spec.driftAmp, Math.abs(baseVal) * (spec.relativeFrac * 0.6))
      : spec.driftAmp;

    let noisy = baseVal + fastWave * effectiveNoiseAmp + slowDrift * effectiveDriftAmp;
    if (typeof field.min === 'number') noisy = Math.max(field.min, noisy);
    if (typeof field.max === 'number') noisy = Math.min(field.max, noisy);

    const scale = Math.pow(10, spec.decimals);
    nextProps[field.key] = Math.round(noisy * scale) / scale;
    dirty = true;
  }

  return dirty ? { ...part, props: nextProps as T } : part;
}
