import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Crosshair, Pause, Play, Trash2, X } from 'lucide-react';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { ScopeTimebaseMs, ScopeVoltsPerDiv, useUiStore } from '@/state/useUiStore';
import { getPartDefinition } from '@/parts/registry';
import { formatVoltage } from '@/engine/mnaSolver';
import { listProbeOptions, measureNodeVoltage, ProbeEndpoint } from '@/utils/probeMeasurements';
import { GlassCircleButton, GlassPanel, GlassPillButton } from '@/components/glass/GlassPrimitives';

interface ScopeSample {
  ch1: number;
  ch2: number;
}

const MAX_SAMPLES = 96;
const TIMEBASE_OPTIONS: ScopeTimebaseMs[] = [5, 10, 25, 50, 100];
const VOLTS_PER_DIV_OPTIONS: ScopeVoltsPerDiv[] = [0.5, 1, 2, 5];

function encodeEndpoint(ep: ProbeEndpoint | null): string {
  return ep ? `${ep.partInstanceId}::${ep.pinId}` : '';
}

function decodeEndpoint(val: string): ProbeEndpoint | null {
  if (!val || !val.includes('::')) return null;
  const idx = val.indexOf('::');
  return { partInstanceId: val.slice(0, idx), pinId: val.slice(idx + 2) };
}

/**
 * Hardware-recorder inspired 2-channel live oscilloscope with independent node probes,
 * adjustable timebase (ms/div), and adjustable voltage scale (V/div).
 */
export const OscilloscopePanel: React.FC = () => {
  const isScopeOpen = useUiStore((s) => s.isScopeOpen);
  const setScopeOpen = useUiStore((s) => s.setScopeOpen);
  const scopePaused = useUiStore((s) => s.scopePaused);
  const setScopePaused = useUiStore((s) => s.setScopePaused);
  const timebase = useUiStore((s) => s.scopeTimebaseMs);
  const setScopeTimebase = useUiStore((s) => s.setScopeTimebase);
  const voltsPerDiv = useUiStore((s) => s.scopeVoltsPerDiv);
  const setScopeVoltsPerDiv = useUiStore((s) => s.setScopeVoltsPerDiv);
  const ch1Probe = useUiStore((s) => s.scopeCh1Probe);
  const ch2Probe = useUiStore((s) => s.scopeCh2Probe);
  const setCh1Probe = useUiStore((s) => s.setScopeCh1Probe);
  const setCh2Probe = useUiStore((s) => s.setScopeCh2Probe);
  const probeMode = useUiStore((s) => s.probeMode);
  const setProbeMode = useUiStore((s) => s.setProbeMode);

  const isRunning = useCircuitStore((s) => s.isRunning);
  const parts = useCircuitStore((s) => s.parts);
  const wires = useCircuitStore((s) => s.wires);
  const selectedPartIds = useCircuitStore((s) => s.selectedPartIds);
  const snapshot = useSimulationStore((s) => s.snapshot);

  const [samples, setSamples] = useState<ScopeSample[]>([]);
  const latestProbeRef = useRef<ScopeSample>({ ch1: 0, ch2: 0 });

  const probeOptions = useMemo(
    () => listProbeOptions(parts, wires, snapshot),
    [parts, wires, snapshot]
  );

  // Determine CH1 & CH2 probe targets from explicit probes OR smart circuit auto-selection
  const selectedPart =
    selectedPartIds.length === 1 ? parts.find((p) => p.instanceId === selectedPartIds[0]) : undefined;
  const selectedDef = selectedPart ? getPartDefinition(selectedPart.partId) : undefined;

  let ch1Label = 'CH1: Key Output';
  let ch2Label = 'CH2: Supply Rail';
  let ch1Val = 0;
  let ch2Val = 0;

  if (snapshot) {
    if (ch1Probe) {
      const opt = probeOptions.find(
        (o) => o.endpoint.partInstanceId === ch1Probe.partInstanceId && o.endpoint.pinId === ch1Probe.pinId
      );
      ch1Label = `CH1: ${opt?.label ?? `${ch1Probe.partInstanceId}.${ch1Probe.pinId}`}`;
      ch1Val = measureNodeVoltage(snapshot, ch1Probe) ?? 0;
    } else if (selectedPart && selectedDef) {
      const st = snapshot.partStates[selectedPart.instanceId];
      const pin1 =
        selectedDef.pins.find(
          (p) =>
            p.electricalType === 'output' ||
            p.electricalType === 'pwm' ||
            p.electricalType === 'digital' ||
            p.electricalType === 'analog'
        ) ?? selectedDef.pins[0];
      if (pin1 && st) {
        ch1Label = `CH1: ${selectedDef.name} (${pin1.shortLabel ?? pin1.id})`;
        ch1Val = st.pinVoltages[pin1.id] ?? 0;
      }
    } else {
      const mcu = parts.find((p) =>
        ['arduino-uno', 'esp32-devkit', 'esp8266-nodemcu', 'raspberry-pi-pico'].includes(p.partId)
      );
      const led = parts.find((p) => p.partId === 'led');
      if (mcu && snapshot.partStates[mcu.instanceId]) {
        const pv = snapshot.partStates[mcu.instanceId].pinVoltages;
        const probePin = ['D13', 'D9', 'GPIO2', 'D4', 'GP2', 'GP13'].find((k) => pv[k] !== undefined);
        if (probePin) {
          ch1Label = `CH1: ${probePin}`;
          ch1Val = pv[probePin] ?? 0;
        }
      } else if (led && snapshot.partStates[led.instanceId]) {
        ch1Label = 'CH1: LED Anode';
        ch1Val = snapshot.partStates[led.instanceId].pinVoltages.anode ?? 0;
      }
    }

    if (ch2Probe) {
      const opt = probeOptions.find(
        (o) => o.endpoint.partInstanceId === ch2Probe.partInstanceId && o.endpoint.pinId === ch2Probe.pinId
      );
      ch2Label = `CH2: ${opt?.label ?? `${ch2Probe.partInstanceId}.${ch2Probe.pinId}`}`;
      ch2Val = measureNodeVoltage(snapshot, ch2Probe) ?? 0;
    } else {
      const railPart = parts.find((p) =>
        ['battery', 'usb-power', 'arduino-uno', 'esp32-devkit', 'esp8266-nodemcu', 'raspberry-pi-pico'].includes(p.partId)
      );
      if (railPart && snapshot.partStates[railPart.instanceId]) {
        const pv = snapshot.partStates[railPart.instanceId].pinVoltages;
        ch2Val = pv.pos ?? pv.vcc ?? pv['5V'] ?? pv['3V3'] ?? 0;
        ch2Label =
          railPart.partId === 'battery' || railPart.partId === 'usb-power'
            ? 'CH2: Supply +'
            : 'CH2: Board Rail';
      }
    }
  }

  latestProbeRef.current = { ch1: ch1Val, ch2: ch2Val };

  useEffect(() => {
    if (!isScopeOpen || !isRunning || scopePaused) return;
    const intervalMs = Math.max(20, timebase);
    const id = window.setInterval(() => {
      const next = latestProbeRef.current;
      setSamples((prev) => [...prev.slice(-(MAX_SAMPLES - 1)), next]);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [isScopeOpen, isRunning, scopePaused, timebase]);

  if (!isScopeOpen) return null;

  const width = 380;
  const height = 132;
  // 4 vertical grid divisions (or 6 effective headroom) controlled directly by V/div scale
  const fullScaleV = Math.max(1, voltsPerDiv * 5);
  const toY = (v: number) => {
    const norm = Math.max(0, Math.min(1, v / fullScaleV));
    return height - 10 - norm * (height - 20);
  };

  const buildPath = (getter: (s: ScopeSample) => number) => {
    if (samples.length === 0) return '';
    return samples
      .map((s, idx) => {
        const x = (idx / (MAX_SAMPLES - 1)) * width;
        const y = toY(getter(s));
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const ch1Min = samples.length ? Math.min(...samples.map((s) => s.ch1)) : ch1Val;
  const ch1Max = samples.length ? Math.max(...samples.map((s) => s.ch1)) : ch1Val;
  const ch2Min = samples.length ? Math.min(...samples.map((s) => s.ch2)) : ch2Val;
  const ch2Max = samples.length ? Math.max(...samples.map((s) => s.ch2)) : ch2Val;

  return (
    <div className="pointer-events-none fixed bottom-20 right-5 z-40 lg:right-[324px]">
      <GlassPanel
        ariaLabel="Oscilloscope Waveform Panel"
        data-testid="oscilloscope-panel"
        className="pointer-events-auto flex w-[450px] max-w-[92vw] flex-col gap-2.5 overflow-hidden p-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-full text-white"
              style={{ background: 'var(--accent-gradient)' }}
            >
              <Activity className="h-3.5 w-3.5" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                2-Channel Oscilloscope
              </h3>
              <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                {timebase} ms/div • {voltsPerDiv} V/div (Full {fullScaleV.toFixed(1)}V)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <GlassPillButton onClick={() => setScopePaused(!scopePaused)}>
              {scopePaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
              <span>{scopePaused ? 'Resume' : 'Hold'}</span>
            </GlassPillButton>
            <GlassPillButton onClick={() => setSamples([])} title="Clear scope buffer">
              <Trash2 className="h-3 w-3" />
            </GlassPillButton>
            <GlassCircleButton label="Close Waveform Scope" onClick={() => setScopeOpen(false)}>
              <X className="h-4 w-4" />
            </GlassCircleButton>
          </div>
        </div>

        {/* Adjustable Time Scale & Voltage Scale Controls */}
        <div className="grid gap-1.5 sm:grid-cols-2">
          <div className="flex items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-2 py-1">
            <span className="font-mono text-[9.5px] font-semibold text-[var(--text-muted)]">
              Time:
            </span>
            <div className="flex flex-1 flex-wrap gap-0.5">
              {TIMEBASE_OPTIONS.map((ms) => (
                <button
                  key={ms}
                  type="button"
                  data-testid={`scope-timebase-${ms}`}
                  onClick={() => setScopeTimebase(ms)}
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[9.5px] transition ${
                    timebase === ms
                      ? 'glass-accent-btn font-bold'
                      : 'text-[var(--text-secondary)] hover:bg-white/15'
                  }`}
                >
                  {ms}ms
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-2 py-1">
            <span className="font-mono text-[9.5px] font-semibold text-[var(--text-muted)]">
              Scale:
            </span>
            <div className="flex flex-1 flex-wrap gap-0.5">
              {VOLTS_PER_DIV_OPTIONS.map((v) => (
                <button
                  key={v}
                  type="button"
                  data-testid={`scope-vdiv-${v}`}
                  onClick={() => setScopeVoltsPerDiv(v)}
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[9.5px] transition ${
                    voltsPerDiv === v
                      ? 'glass-accent-btn font-bold'
                      : 'text-[var(--text-secondary)] hover:bg-white/15'
                  }`}
                >
                  {v}V
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Phosphor CRT Dot-Matrix Screen */}
        <div
          className="relative overflow-hidden rounded-2xl border border-white/25 bg-slate-950/90 p-2"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.09) 1px, transparent 0)',
            backgroundSize: '12px 12px',
          }}
        >
          <svg viewBox={`0 0 ${width} ${height}`} className="h-32 w-full">
            {[0.2, 0.4, 0.6, 0.8].map((f) => (
              <line
                key={f}
                x1="0"
                y1={height * f}
                x2={width}
                y2={height * f}
                stroke="rgba(148,163,184,0.16)"
                strokeDasharray="3 4"
              />
            ))}
            {samples.length > 1 && (
              <path
                d={buildPath((s) => s.ch2)}
                fill="none"
                stroke="rgba(45, 212, 191, 0.85)"
                strokeWidth="1.7"
              />
            )}
            {samples.length > 1 && (
              <path
                d={buildPath((s) => s.ch1)}
                fill="none"
                stroke="#ff7a3d"
                strokeWidth="2.3"
                style={{ filter: 'drop-shadow(0 0 4px rgba(255,122,61,0.75))' }}
              />
            )}
          </svg>
        </div>

        {/* CH1 & CH2 Independent Probe Pickers + Live Measurements */}
        <div className="space-y-1.5 font-mono text-[10px]">
          <div className="flex items-center gap-1.5">
            <span className="w-8 shrink-0 font-bold text-orange-800 dark:text-[#ff7a3d]">● CH1</span>
            <select
              aria-label="Oscilloscope CH1 probe node"
              value={encodeEndpoint(ch1Probe)}
              onChange={(e) => setCh1Probe(decodeEndpoint(e.target.value))}
              className="glass-focus min-w-0 flex-1 rounded-lg border border-white/20 bg-white/10 px-2 py-1 text-[10px] text-[var(--text-primary)]"
            >
              <option value="" className="bg-slate-900 text-white">
                Auto ({ch1Label.replace(/^CH1:\s*/, '')})
              </option>
              {probeOptions.map((opt) => (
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
              data-testid="scope-pick-ch1-btn"
              onClick={() => setProbeMode(probeMode === 'scope-ch1' ? 'none' : 'scope-ch1')}
              className={`glass-focus flex h-6 shrink-0 items-center gap-1 rounded-lg px-2 text-[9.5px] font-semibold ${
                probeMode === 'scope-ch1'
                  ? 'glass-accent-btn'
                  : 'border border-white/20 bg-white/10 text-[var(--text-secondary)]'
              }`}
            >
              <Crosshair className="h-3 w-3" /> Pick
            </button>
            <span className="shrink-0 font-semibold text-orange-800 dark:text-[#ff7a3d]">
              {formatVoltage(ch1Val)} (Vpp {(ch1Max - ch1Min).toFixed(2)}V)
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-8 shrink-0 font-bold text-teal-800 dark:text-teal-400">● CH2</span>
            <select
              aria-label="Oscilloscope CH2 probe node"
              value={encodeEndpoint(ch2Probe)}
              onChange={(e) => setCh2Probe(decodeEndpoint(e.target.value))}
              className="glass-focus min-w-0 flex-1 rounded-lg border border-white/20 bg-white/10 px-2 py-1 text-[10px] text-[var(--text-primary)]"
            >
              <option value="" className="bg-slate-900 text-white">
                Auto ({ch2Label.replace(/^CH2:\s*/, '')})
              </option>
              {probeOptions.map((opt) => (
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
              data-testid="scope-pick-ch2-btn"
              onClick={() => setProbeMode(probeMode === 'scope-ch2' ? 'none' : 'scope-ch2')}
              className={`glass-focus flex h-6 shrink-0 items-center gap-1 rounded-lg px-2 text-[9.5px] font-semibold ${
                probeMode === 'scope-ch2'
                  ? 'glass-accent-btn'
                  : 'border border-white/20 bg-white/10 text-[var(--text-secondary)]'
              }`}
            >
              <Crosshair className="h-3 w-3" /> Pick
            </button>
            <span className="shrink-0 font-semibold text-teal-800 dark:text-teal-400">
              {formatVoltage(ch2Val)} (Vpp {(ch2Max - ch2Min).toFixed(2)}V)
            </span>
          </div>
        </div>
      </GlassPanel>
    </div>
  );
};

