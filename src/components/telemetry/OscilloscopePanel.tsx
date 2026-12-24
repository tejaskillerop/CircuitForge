import React, { useEffect, useRef, useState } from 'react';
import { Activity, Pause, Play, Trash2, X } from 'lucide-react';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { useUiStore } from '@/state/useUiStore';
import { getPartDefinition } from '@/parts/registry';
import { formatVoltage } from '@/engine/mnaSolver';
import { GlassCircleButton, GlassPanel, GlassPillButton } from '@/components/glass/GlassPrimitives';

interface ScopeSample {
  ch1: number;
  ch2: number;
}

const MAX_SAMPLES = 96;

/**
 * Hardware-recorder inspired oscilloscope waveform panel plotting live voltage channels.
 */
export const OscilloscopePanel: React.FC = () => {
  const isScopeOpen = useUiStore((s) => s.isScopeOpen);
  const setScopeOpen = useUiStore((s) => s.setScopeOpen);
  const scopePaused = useUiStore((s) => s.scopePaused);
  const setScopePaused = useUiStore((s) => s.setScopePaused);
  const timebase = useUiStore((s) => s.scopeTimebaseMs);

  const isRunning = useCircuitStore((s) => s.isRunning);
  const parts = useCircuitStore((s) => s.parts);
  const selectedPartIds = useCircuitStore((s) => s.selectedPartIds);
  const snapshot = useSimulationStore((s) => s.snapshot);

  const [samples, setSamples] = useState<ScopeSample[]>([]);
  const latestProbeRef = useRef<ScopeSample>({ ch1: 0, ch2: 0 });

  // Determine CH1 & CH2 probe targets from selected part or main circuit signal + rail
  const selectedPart =
    selectedPartIds.length === 1 ? parts.find((p) => p.instanceId === selectedPartIds[0]) : undefined;
  const selectedDef = selectedPart ? getPartDefinition(selectedPart.partId) : undefined;

  let ch1Label = 'CH1: Key Output';
  let ch2Label = 'CH2: Supply Rail';
  let ch1Val = 0;
  let ch2Val = 0;

  if (snapshot) {
    if (selectedPart && selectedDef) {
      const st = snapshot.partStates[selectedPart.instanceId];
      const pin1 = selectedDef.pins.find((p) => p.electricalType === 'output' || p.electricalType === 'pwm' || p.electricalType === 'digital' || p.electricalType === 'analog') ?? selectedDef.pins[0];
      if (pin1 && st) {
        ch1Label = `CH1: ${selectedDef.name} (${pin1.shortLabel ?? pin1.id})`;
        ch1Val = st.pinVoltages[pin1.id] ?? 0;
      }
    } else {
      const mcu = parts.find((p) => ['arduino-uno', 'esp32-devkit', 'esp8266-nodemcu', 'raspberry-pi-pico'].includes(p.partId));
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

    const railPart = parts.find((p) => ['battery', 'usb-power', 'arduino-uno', 'esp32-devkit', 'esp8266-nodemcu', 'raspberry-pi-pico'].includes(p.partId));
    if (railPart && snapshot.partStates[railPart.instanceId]) {
      const pv = snapshot.partStates[railPart.instanceId].pinVoltages;
      ch2Val = pv.pos ?? pv.vcc ?? pv['5V'] ?? pv['3V3'] ?? 0;
      ch2Label = railPart.partId === 'battery' || railPart.partId === 'usb-power' ? 'CH2: Supply +' : 'CH2: Board Rail';
    }
  }

  latestProbeRef.current = { ch1: ch1Val, ch2: ch2Val };

  useEffect(() => {
    if (!isScopeOpen || !isRunning || scopePaused) return;
    const intervalMs = Math.max(30, timebase);
    const id = window.setInterval(() => {
      const next = latestProbeRef.current;
      setSamples((prev) => [...prev.slice(-(MAX_SAMPLES - 1)), next]);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [isScopeOpen, isRunning, scopePaused, timebase]);

  if (!isScopeOpen) return null;

  const width = 380;
  const height = 132;
  const maxV = Math.max(5.5, ...samples.map((s) => Math.max(s.ch1, s.ch2)));
  const toY = (v: number) => height - 10 - (Math.max(0, v) / maxV) * (height - 20);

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

  const ch1Min = samples.length ? Math.min(...samples.map((s) => s.ch1)) : 0;
  const ch1Max = samples.length ? Math.max(...samples.map((s) => s.ch1)) : 0;

  return (
    <div className="pointer-events-none fixed bottom-20 right-5 z-40 lg:right-[324px]">
      <GlassPanel
        ariaLabel="Oscilloscope Waveform Panel"
        className="pointer-events-auto flex w-[430px] max-w-[92vw] flex-col overflow-hidden p-4"
      >
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-full text-white"
              style={{ background: 'var(--accent-gradient)' }}
            >
              <Activity className="h-3.5 w-3.5" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Hardware Waveform Scope
              </h3>
              <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                {timebase} ms/div • Vmax {maxV.toFixed(1)}V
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

        {/* Phosphor CRT Dot-Matrix Screen */}
        <div
          className="relative overflow-hidden rounded-2xl border border-white/25 bg-slate-950/90 p-2"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.09) 1px, transparent 0)',
            backgroundSize: '12px 12px',
          }}
        >
          <svg viewBox={`0 0 ${width} ${height}`} className="h-32 w-full">
            {/* Horizontal graticule lines */}
            {[0.25, 0.5, 0.75].map((f) => (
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
            {/* CH2 Supply Rail trace */}
            {samples.length > 1 && (
              <path d={buildPath((s) => s.ch2)} fill="none" stroke="rgba(45, 212, 191, 0.65)" strokeWidth="1.6" />
            )}
            {/* CH1 Primary Signal trace in glowing orange */}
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

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
          <span className="text-[#ff7a3d]">
            ● {ch1Label}: {formatVoltage(ch1Val)} (Vpp {(ch1Max - ch1Min).toFixed(2)}V)
          </span>
          <span className="text-teal-400">
            ● {ch2Label}: {formatVoltage(ch2Val)}
          </span>
        </div>
      </GlassPanel>
    </div>
  );
};
