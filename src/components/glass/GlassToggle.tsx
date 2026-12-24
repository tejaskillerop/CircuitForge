import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface GlassToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}

/**
 * Signature glossy glass toggle switch with a glowing orange-to-coral core
 * and raised tactile micro-dots on the sliding glass thumb.
 */
export const GlassToggle: React.FC<GlassToggleProps> = ({
  checked,
  onChange,
  label = 'Simulation power switch',
}) => {
  const reducedMotion = useReducedMotion();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="group relative inline-flex h-11 w-[92px] items-center rounded-full p-1 transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
      style={{
        background: checked
          ? 'linear-gradient(135deg, rgba(255,140,56,0.94) 0%, rgba(255,76,76,0.92) 100%)'
          : 'var(--pill-bg)',
        border: '1px solid rgba(255, 255, 255, 0.55)',
        boxShadow: checked
          ? '0 0 28px rgba(255, 108, 52, 0.65), inset 0 2px 6px rgba(255, 232, 198, 0.55)'
          : 'inset 0 2px 6px rgba(0, 0, 0, 0.16), inset 0 1px 0 rgba(255,255,255,0.45)',
      }}
    >
      {/* Inner core label */}
      <span
        className={`pointer-events-none absolute text-[11px] font-semibold tracking-wider uppercase transition-opacity ${
          checked ? 'left-3.5 text-white opacity-95' : 'right-3 text-[var(--text-secondary)] opacity-80'
        }`}
      >
        {checked ? 'RUN' : 'OFF'}
      </span>

      {/* Sliding glossy glass thumb with raised micro-dots */}
      <motion.span
        layout={!reducedMotion}
        transition={
          reducedMotion
            ? { duration: 0 }
            : { type: 'spring', stiffness: 460, damping: 30 }
        }
        className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full ${
          checked ? 'ml-auto' : 'mr-auto'
        }`}
        style={{
          background:
            'linear-gradient(160deg, rgba(255,255,255,0.92) 0%, rgba(242,244,249,0.68) 65%, rgba(218,224,235,0.75) 100%)',
          border: '1px solid rgba(255,255,255,0.85)',
          boxShadow:
            '0 6px 14px rgba(15, 23, 42, 0.25), inset 0 1px 2px rgba(255,255,255,0.95)',
        }}
      >
        <span className="grid grid-cols-2 gap-[3px]" aria-hidden="true">
          <span className="h-1 w-1 rounded-full bg-slate-500/45 shadow-inner" />
          <span className="h-1 w-1 rounded-full bg-slate-500/45 shadow-inner" />
          <span className="h-1 w-1 rounded-full bg-slate-500/45 shadow-inner" />
          <span className="h-1 w-1 rounded-full bg-slate-500/45 shadow-inner" />
        </span>
      </motion.span>
    </button>
  );
};
