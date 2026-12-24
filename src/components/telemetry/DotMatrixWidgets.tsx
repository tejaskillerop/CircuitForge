import React from 'react';
import { formatCurrent, formatPower, formatVoltage } from '@/engine/mnaSolver';
import { SimulationSnapshot } from '@/engine/types';
import { PartInstance } from '@/parts/types';

interface DotMatrixTelemetryProps {
  parts: PartInstance[];
  snapshot: SimulationSnapshot | null;
  isRunning: boolean;
  serialOutput: string;
}

const TOTAL_DOTS = 14;

/**
 * Single-accent (#ff7a3d) Dot-Matrix gauge cards inspired by minimalist hardware dashboards.
 */
export const DotMatrixTelemetry: React.FC<DotMatrixTelemetryProps> = ({
  parts,
  snapshot,
  isRunning,
  serialOutput,
}) => {
  // Compute peak bus voltage & total supply current across active circuit
  let peakVoltage = 0;
  let totalCurrentAmps = 0;
  let totalPowerWatts = 0;

  if (snapshot) {
    for (const v of Object.values(snapshot.nodeVoltages)) {
      if (Math.abs(v) > peakVoltage) peakVoltage = Math.abs(v);
    }
    for (const p of parts) {
      const st = snapshot.partStates[p.instanceId];
      if (!st) continue;
      totalPowerWatts += st.powerWatts;
      if (p.partId === 'battery' || p.partId === 'usb-power' || p.partId === 'arduino-uno' || p.partId === 'esp32-devkit' || p.partId === 'esp8266-nodemcu' || p.partId === 'raspberry-pi-pico') {
        const railI = Math.abs(st.pinCurrents.pos ?? st.pinCurrents.vcc ?? st.pinCurrents['5V'] ?? st.pinCurrents['3V3'] ?? 0);
        const ioI = Object.values(st.pinCurrents).reduce((acc, c) => acc + Math.max(0, -c), 0);
        totalCurrentAmps += Math.max(railI, ioI * 0.5);
      }
    }
  }

  const voltDots = isRunning ? Math.min(TOTAL_DOTS, Math.max(peakVoltage > 0.1 ? 1 : 0, Math.round((peakVoltage / 12) * TOTAL_DOTS))) : 0;
  const ampDots = isRunning ? Math.min(TOTAL_DOTS, Math.max(totalCurrentAmps > 0.0005 ? 1 : 0, Math.round((Math.min(0.5, totalCurrentAmps) / 0.25) * TOTAL_DOTS))) : 0;
  const hasSerial = serialOutput.trim().length > 0;

  return (
    <div
      aria-label="Dot Matrix Telemetry Gauges"
      className="space-y-2 rounded-2xl border border-white/20 bg-slate-950/75 p-3 text-slate-100 shadow-inner"
      style={{
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 0)',
        backgroundSize: '8px 8px',
      }}
    >
      <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
        <span>Dot-Matrix Telemetry</span>
        <span className={isRunning ? 'text-[#ff7a3d]' : 'text-slate-500'}>
          {isRunning ? '● ACTIVE' : '○ STANDBY'}
        </span>
      </div>

      {/* Voltage Dotted Gauge */}
      <div>
        <div className="flex items-baseline justify-between font-mono text-[11px]">
          <span className="text-slate-400">PEAK RAIL</span>
          <span className="font-semibold text-[#ff7a3d]">
            {isRunning ? formatVoltage(peakVoltage) : '-- V'}
          </span>
        </div>
        <div className="mt-1 flex gap-1">
          {Array.from({ length: TOTAL_DOTS }).map((_, idx) => (
            <span
              key={idx}
              className="h-2 flex-1 rounded-full transition-colors"
              style={{
                backgroundColor: idx < voltDots ? '#ff7a3d' : 'rgba(255,255,255,0.1)',
                boxShadow: idx < voltDots ? '0 0 6px rgba(255,122,61,0.65)' : undefined,
              }}
            />
          ))}
        </div>
      </div>

      {/* Current Dotted Gauge */}
      <div>
        <div className="flex items-baseline justify-between font-mono text-[11px]">
          <span className="text-slate-400">LOAD DRAW</span>
          <span className="font-semibold text-[#ff7a3d]">
            {isRunning ? `${formatCurrent(totalCurrentAmps)} • ${formatPower(totalPowerWatts)}` : '-- mA'}
          </span>
        </div>
        <div className="mt-1 flex gap-1">
          {Array.from({ length: TOTAL_DOTS }).map((_, idx) => (
            <span
              key={idx}
              className="h-2 flex-1 rounded-full transition-colors"
              style={{
                backgroundColor: idx < ampDots ? '#ff7a3d' : 'rgba(255,255,255,0.1)',
                boxShadow: idx < ampDots ? '0 0 6px rgba(255,122,61,0.65)' : undefined,
              }}
            />
          ))}
        </div>
      </div>

      {/* Serial / Data Activity Bar */}
      <div className="flex items-center justify-between border-t border-white/10 pt-1.5 font-mono text-[10px]">
        <span className="text-slate-400">UART STREAM</span>
        <span className={isRunning && hasSerial ? 'text-[#ff7a3d]' : 'text-slate-500'}>
          {isRunning && hasSerial ? `${serialOutput.trim().split('\n').slice(-1)[0].slice(0, 18)}` : 'IDLE'}
        </span>
      </div>
    </div>
  );
};
