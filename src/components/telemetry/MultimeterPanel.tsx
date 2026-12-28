import React, { useMemo, useState } from 'react';
import { Crosshair, Gauge, Pause, Play, RotateCcw, X } from 'lucide-react';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { MultimeterMode, useUiStore } from '@/state/useUiStore';
import {
  formatOhms,
  listProbeOptions,
  measureEquivalentResistance,
  measureNodeCurrent,
  measureNodeVoltage,
  ProbeEndpoint,
} from '@/utils/probeMeasurements';
import { GlassCircleButton, GlassPanel, GlassPillButton } from '@/components/glass/GlassPrimitives';

function encodeEndpoint(ep: ProbeEndpoint | null): string {
  return ep ? `${ep.partInstanceId}::${ep.pinId}` : '';
}

function decodeEndpoint(val: string): ProbeEndpoint | null {
  if (!val || !val.includes('::')) return null;
  const idx = val.indexOf('::');
  return {
    partInstanceId: val.slice(0, idx),
    pinId: val.slice(idx + 2),
  };
}

/**
 * Interactive Virtual Digital Multimeter (V, mA/A, Ohms) that probes any circuit node/pin.
 */
export const MultimeterPanel: React.FC = () => {
  const isMultimeterOpen = useUiStore((s) => s.isMultimeterOpen);
  const setMultimeterOpen = useUiStore((s) => s.setMultimeterOpen);
  const mode = useUiStore((s) => s.multimeterMode);
  const setMode = useUiStore((s) => s.setMultimeterMode);
  const posProbe = useUiStore((s) => s.multimeterPosProbe);
  const comProbe = useUiStore((s) => s.multimeterComProbe);
  const setPosProbe = useUiStore((s) => s.setMultimeterPosProbe);
  const setComProbe = useUiStore((s) => s.setMultimeterComProbe);
  const probeMode = useUiStore((s) => s.probeMode);
  const setProbeMode = useUiStore((s) => s.setProbeMode);

  const isRunning = useCircuitStore((s) => s.isRunning);
  const parts = useCircuitStore((s) => s.parts);
  const wires = useCircuitStore((s) => s.wires);
  const snapshot = useSimulationStore((s) => s.snapshot);

  const [heldValue, setHeldValue] = useState<string | null>(null);

  const options = useMemo(
    () => listProbeOptions(parts, wires, snapshot),
    [parts, wires, snapshot]
  );

  if (!isMultimeterOpen) return null;

  // Resolve default positive probe if user hasn't picked one yet
  const effectivePosProbe: ProbeEndpoint | null =
    posProbe ?? options[0]?.endpoint ?? null;

  let displayValue = '--';
  let subLabel = 'Select or click any pin on the canvas to probe';

  if (mode === 'voltage') {
    const vPos = measureNodeVoltage(snapshot, effectivePosProbe);
    const vCom = comProbe ? measureNodeVoltage(snapshot, comProbe) : 0;
    if (!isRunning && vPos === null) {
      displayValue = '0.00 V';
      subLabel = 'Press Run or pick an energized pin';
    } else if (vPos !== null && vCom !== null) {
      displayValue = formatVoltage(vPos - vCom);
      subLabel = comProbe ? 'Differential V(+ - COM)' : 'DC Voltage wrt GND (0V)';
    }
  } else if (mode === 'current') {
    const iAmps = measureNodeCurrent(snapshot, parts, wires, effectivePosProbe);
    if (!isRunning && iAmps === null) {
      displayValue = '0 mA';
      subLabel = 'Press Run to measure pin/branch current';
    } else if (iAmps !== null) {
      displayValue = formatCurrent(iAmps);
      subLabel = 'Branch / wire current at probed terminal';
    }
  } else {
    const ohms = measureEquivalentResistance(parts, wires, effectivePosProbe, comProbe);
    displayValue = formatOhms(ohms);
    subLabel = isRunning
      ? 'Power is ON — showing de-energized passive equivalent Ω'
      : 'Passive node resistance (Ω)';
  }

  const shownReadout = heldValue ?? displayValue;

  const modes: Array<{ id: MultimeterMode; label: string; unit: string }> = [
    { id: 'voltage', label: 'Voltage', unit: 'V DC' },
    { id: 'current', label: 'Current', unit: 'mA / A' },
    { id: 'resistance', label: 'Resistance', unit: 'Ω' },
  ];

  return (
    <div className="pointer-events-none fixed bottom-20 left-16 z-40 sm:left-20">
      <GlassPanel
        ariaLabel="Virtual Digital Multimeter"
        data-testid="multimeter-panel"
        className="pointer-events-auto flex w-[340px] max-w-[88vw] flex-col gap-3 p-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-full text-white"
              style={{ background: 'var(--accent-gradient)' }}
            >
              <Gauge className="h-3.5 w-3.5" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Virtual Multimeter
              </h3>
              <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                Probe any node or pin
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <GlassPillButton
              onClick={() => setHeldValue(heldValue ? null : displayValue)}
              title="Hold current reading"
            >
              {heldValue ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
              <span>{heldValue ? 'Live' : 'Hold'}</span>
            </GlassPillButton>
            <GlassCircleButton
              label="Close Virtual Multimeter"
              onClick={() => setMultimeterOpen(false)}
            >
              <X className="h-4 w-4" />
            </GlassCircleButton>
          </div>
        </div>

        {/* Mode Selector (V / I / Ohm) */}
        <div className="grid grid-cols-3 gap-1.5">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              data-testid={`multimeter-mode-${m.id}`}
              onClick={() => {
                setHeldValue(null);
                setMode(m.id);
              }}
              className={`glass-focus rounded-xl border px-2 py-1.5 text-center transition ${
                mode === m.id
                  ? 'glass-accent-btn font-semibold'
                  : 'border-[var(--glass-border)] bg-white/10 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <div className="text-[11px]">{m.label}</div>
              <div className="font-mono text-[9px] opacity-80">{m.unit}</div>
            </button>
          ))}
        </div>

        {/* Dot-Matrix LCD Readout */}
        <div className="rounded-2xl border border-white/25 bg-slate-950/90 px-4 py-3 text-right shadow-inner">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
            <span>{mode}</span>
            {heldValue && <span className="text-amber-400">HOLD</span>}
          </div>
          <div
            data-testid="multimeter-readout"
            className="mt-0.5 font-mono text-2xl font-bold tracking-tight text-orange-300"
          >
            {shownReadout}
          </div>
          <div className="mt-0.5 truncate text-[10px] text-slate-400">{subLabel}</div>
        </div>

        {/* Positive (+) Red Probe & Negative (COM) Black Probe */}
        <div className="space-y-2 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-11 shrink-0 font-mono text-[10px] font-bold text-rose-700 dark:text-rose-400">
              V+ / Ω
            </span>
            <select
              aria-label="Multimeter positive probe node"
              value={encodeEndpoint(effectivePosProbe)}
              onChange={(e) => {
                setHeldValue(null);
                setPosProbe(decodeEndpoint(e.target.value));
              }}
              className="glass-focus min-w-0 flex-1 rounded-xl border border-white/25 bg-white/15 px-2 py-1 font-mono text-[11px] text-[var(--text-primary)]"
            >
              {options.length === 0 && <option value="">No nodes available</option>}
              {options.map((opt) => (
                <option
                  key={encodeEndpoint(opt.endpoint)}
                  value={encodeEndpoint(opt.endpoint)}
                  className="bg-slate-900 text-white"
                >
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              data-testid="multimeter-pick-pos-btn"
              title="Click any pin or breadboard hole on canvas"
              onClick={() =>
                setProbeMode(probeMode === 'multimeter-pos' ? 'none' : 'multimeter-pos')
              }
              className={`glass-focus flex h-7 shrink-0 items-center gap-1 rounded-xl px-2 text-[10px] font-semibold ${
                probeMode === 'multimeter-pos'
                  ? 'glass-accent-btn'
                  : 'border border-white/25 bg-white/10 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Crosshair className="h-3 w-3" />
              Pick
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-11 shrink-0 font-mono text-[10px] font-bold text-teal-800 dark:text-teal-400">
              COM −
            </span>
            <select
              aria-label="Multimeter COM reference node"
              value={encodeEndpoint(comProbe)}
              onChange={(e) => {
                setHeldValue(null);
                setComProbe(decodeEndpoint(e.target.value));
              }}
              className="glass-focus min-w-0 flex-1 rounded-xl border border-white/25 bg-white/15 px-2 py-1 font-mono text-[11px] text-[var(--text-primary)]"
            >
              <option value="" className="bg-slate-900 text-white">
                GND Reference (0V)
              </option>
              {options.map((opt) => (
                <option
                  key={encodeEndpoint(opt.endpoint)}
                  value={encodeEndpoint(opt.endpoint)}
                  className="bg-slate-900 text-white"
                >
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              data-testid="multimeter-pick-com-btn"
              title="Click reference pin on canvas"
              onClick={() =>
                setProbeMode(probeMode === 'multimeter-com' ? 'none' : 'multimeter-com')
              }
              className={`glass-focus flex h-7 shrink-0 items-center gap-1 rounded-xl px-2 text-[10px] font-semibold ${
                probeMode === 'multimeter-com'
                  ? 'glass-accent-btn'
                  : 'border border-white/25 bg-white/10 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Crosshair className="h-3 w-3" />
              Pick
            </button>
            {comProbe && (
              <button
                type="button"
                title="Reset COM to 0V GND"
                onClick={() => setComProbe(null)}
                className="glass-focus flex h-7 w-7 items-center justify-center rounded-xl border border-white/25 bg-white/10 text-[var(--text-secondary)]"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      </GlassPanel>
    </div>
  );
};
