import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Play, Square } from 'lucide-react';
import { useUiStore } from '@/state/useUiStore';

interface TactileRunControlProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}

const KNOB_ANGLES: Record<number, number> = {
  10: -115,
  25: -40,
  50: 40,
  100: 115,
};

/**
 * Hardware-recorder inspired tactile RUN/STOP deck with chunky recessed key & timebase encoder knob.
 */
export const TactileRunControl: React.FC<TactileRunControlProps> = ({
  checked,
  onChange,
  label,
}) => {
  const reducedMotion = useReducedMotion();
  const timebase = useUiStore((s) => s.scopeTimebaseMs);
  const cycleScopeTimebase = useUiStore((s) => s.cycleScopeTimebase);
  const setScopeOpen = useUiStore((s) => s.setScopeOpen);
  const knobAngle = KNOB_ANGLES[timebase] ?? -40;

  return (
    <div className="flex items-center gap-2 rounded-full border border-white/35 bg-black/15 px-2 py-1 shadow-inner dark:bg-black/35">
      {/* Chunky Hardware Push Key */}
      <motion.button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label ?? (checked ? 'Stop simulation' : 'Run simulation')}
        onClick={() => onChange(!checked)}
        whileTap={reducedMotion ? undefined : { scale: 0.96, y: 1 }}
        transition={{ type: 'spring', stiffness: 520, damping: 32 }}
        className={`glass-focus relative flex h-9 items-center gap-2 rounded-full px-3.5 text-xs font-semibold tracking-wide transition ${
          checked
            ? 'border border-orange-200/70 text-white'
            : 'border border-white/35 bg-white/25 text-[var(--text-primary)] hover:bg-white/35 dark:bg-white/10'
        }`}
        style={{
          background: checked
            ? 'linear-gradient(145deg, #ff9244 0%, #ff5830 100%)'
            : undefined,
          boxShadow: checked
            ? '0 6px 20px -2px rgba(255, 98, 48, 0.72), inset 0 1px 0 rgba(255,255,255,0.65)'
            : 'inset 0 1px 0 rgba(255,255,255,0.45), 0 3px 8px rgba(0,0,0,0.18)',
        }}
      >
        <span
          className={`h-2 w-2 rounded-full ${
            checked ? 'bg-white shadow-[0_0_8px_#fff]' : 'bg-orange-500/75'
          }`}
        />
        {checked ? <Square className="h-3 w-3 fill-current" /> : <Play className="h-3 w-3 fill-current" />}
        <span>{checked ? 'STOP' : 'RUN'}</span>
      </motion.button>

      {/* Tactile Detented Hardware Knob (Timebase Dial) */}
      <button
        type="button"
        onClick={() => {
          cycleScopeTimebase();
          setScopeOpen(true);
        }}
        title={`Scope timebase: ${timebase} ms/div (click to step & open Waveform Scope)`}
        aria-label={`Scope timebase knob ${timebase} milliseconds`}
        className="glass-focus group relative flex h-9 items-center gap-1.5 rounded-full border border-white/25 bg-white/15 pl-1.5 pr-2.5 text-[10px] font-mono text-[var(--text-secondary)] transition hover:bg-white/25"
      >
        <span className="relative flex h-6 w-6 items-center justify-center rounded-full border border-white/40 bg-gradient-to-b from-slate-700 to-slate-900 shadow-md">
          <motion.span
            className="absolute inset-0 flex items-start justify-center pt-1"
            animate={{ rotate: knobAngle }}
            transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 360, damping: 24 }}
          >
            <span className="h-2 w-0.5 rounded-full bg-orange-400 shadow-[0_0_5px_#fb923c]" />
          </motion.span>
        </span>
        <span className="hidden font-mono text-[10px] font-semibold text-[var(--text-primary)] sm:inline">
          {timebase}ms
        </span>
      </button>
    </div>
  );
};
