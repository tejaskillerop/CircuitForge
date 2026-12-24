import React, { useEffect, useRef } from 'react';
import { Terminal, Trash2, X } from 'lucide-react';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { GlassCircleButton, GlassPanel, GlassPillButton } from '@/components/glass/GlassPrimitives';

const BAUD_OPTIONS = [9600, 19200, 38400, 57600, 115200];

export const SerialMonitorPanel: React.FC = () => {
  const isOpen = useSimulationStore((s) => s.isSerialOpen);
  const setOpen = useSimulationStore((s) => s.setSerialOpen);
  const serialOutput = useSimulationStore((s) => s.serialOutput);
  const clearSerial = useSimulationStore((s) => s.clearSerial);
  const baudRate = useCircuitStore((s) => s.baudRate);
  const setBaudRate = useCircuitStore((s) => s.setBaudRate);
  const isRunning = useCircuitStore((s) => s.isRunning);

  const outputRef = useRef<HTMLPreElement | null>(null);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [serialOutput]);

  if (!isOpen) return null;

  return (
    <div className="pointer-events-none fixed bottom-20 right-5 z-40 flex justify-end">
      <GlassPanel
        ariaLabel="Serial Monitor"
        className="pointer-events-auto flex h-[280px] w-[420px] max-w-[92vw] flex-col overflow-hidden p-4"
      >
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-full text-white"
              style={{ background: 'var(--accent-gradient)' }}
            >
              <Terminal className="h-3.5 w-3.5" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Serial Monitor
              </h3>
              <p className="text-[10px] text-[var(--text-secondary)]">
                {isRunning ? 'Listening on USART0 (TX/RX)' : 'Paused — press RUN to stream'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <select
              aria-label="Baud rate"
              value={baudRate}
              onChange={(e) => setBaudRate(Number(e.target.value))}
              className="glass-focus rounded-full border border-white/35 bg-white/25 px-2.5 py-1 font-mono text-[11px] text-[var(--text-primary)]"
            >
              {BAUD_OPTIONS.map((b) => (
                <option key={b} value={b} className="text-slate-900">
                  {b} baud
                </option>
              ))}
            </select>

            <GlassPillButton onClick={clearSerial} title="Clear serial output">
              <Trash2 className="h-3 w-3" />
              <span>Clear</span>
            </GlassPillButton>

            <GlassCircleButton label="Close Serial Monitor" onClick={() => setOpen(false)}>
              <X className="h-4 w-4" />
            </GlassCircleButton>
          </div>
        </div>

        <pre
          ref={outputRef}
          className="glass-scroll min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-white/25 bg-slate-950/85 p-3 font-mono text-xs leading-relaxed text-emerald-300"
        >
          {serialOutput || (
            <span className="text-slate-400">
              {isRunning
                ? 'Waiting for Serial.print() / Serial.println() output...'
                : 'No serial output yet.'}
            </span>
          )}
        </pre>
      </GlassPanel>
    </div>
  );
};
