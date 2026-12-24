import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  BatteryCharging,
  Cable,
  ClipboardList,
  Cpu,
  MousePointer2,
  Plus,
  Radio,
  RotateCw,
  Sliders,
  X,
} from 'lucide-react';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useUiStore } from '@/state/useUiStore';

interface RadialItem {
  id: string;
  label: string;
  angleDeg: number;
  icon: React.ReactNode;
  onClick: () => void;
}

/**
 * Floating curved Radial Dial Menu for fast canvas tool, category, and action switching.
 */
export const RadialDialMenu: React.FC = () => {
  const [open, setOpen] = useState(false);
  const reducedMotion = useReducedMotion();

  const setActiveTool = useCircuitStore((s) => s.setActiveTool);
  const rotateSelected = useCircuitStore((s) => s.rotateSelected);
  const setShelfCategory = useUiStore((s) => s.setShelfCategory);
  const toggleScope = useUiStore((s) => s.toggleScope);
  const setReportOpen = useUiStore((s) => s.setReportOpen);

  const items: RadialItem[] = [
    {
      id: 'select',
      label: 'Select (V)',
      angleDeg: -85,
      icon: <MousePointer2 className="h-3.5 w-3.5" />,
      onClick: () => setActiveTool('select'),
    },
    {
      id: 'wire',
      label: 'Wire (W)',
      angleDeg: -66,
      icon: <Cable className="h-3.5 w-3.5" />,
      onClick: () => setActiveTool('wire'),
    },
    {
      id: 'power',
      label: 'Power Parts',
      angleDeg: -47,
      icon: <BatteryCharging className="h-3.5 w-3.5" />,
      onClick: () => setShelfCategory('power'),
    },
    {
      id: 'input',
      label: 'Sensors',
      angleDeg: -28,
      icon: <Sliders className="h-3.5 w-3.5" />,
      onClick: () => setShelfCategory('input'),
    },
    {
      id: 'ic',
      label: 'ICs & Drivers',
      angleDeg: -9,
      icon: <Cpu className="h-3.5 w-3.5" />,
      onClick: () => setShelfCategory('ic'),
    },
    {
      id: 'brain',
      label: 'MCUs & Boards',
      angleDeg: 10,
      icon: <Radio className="h-3.5 w-3.5" />,
      onClick: () => setShelfCategory('brain'),
    },
    {
      id: 'scope',
      label: 'Waveform Scope',
      angleDeg: 29,
      icon: <Activity className="h-3.5 w-3.5" />,
      onClick: () => toggleScope(),
    },
    {
      id: 'rotate',
      label: 'Rotate / Report',
      angleDeg: 48,
      icon: <RotateCw className="h-3.5 w-3.5" />,
      onClick: () => {
        if (useCircuitStore.getState().selectedPartIds.length > 0) rotateSelected();
        else setReportOpen(true);
      },
    },
  ];

  const radius = 112;

  return (
    <div className="pointer-events-auto relative z-20 select-none">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="pointer-events-none absolute bottom-5 left-5"
          >
            {/* Subtle curved arc track */}
            <svg width="160" height="160" viewBox="-20 -140 160 160" className="pointer-events-none overflow-visible">
              <path
                d="M 0 -112 A 112 112 0 0 1 85 72"
                fill="none"
                stroke="rgba(255, 122, 61, 0.35)"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
            </svg>

            {items.map((item, idx) => {
              const rad = (item.angleDeg * Math.PI) / 180;
              const tx = Math.cos(rad) * radius;
              const ty = Math.sin(rad) * radius;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-label={item.label}
                  initial={reducedMotion ? false : { x: 0, y: 0, opacity: 0 }}
                  animate={{ x: tx, y: ty, opacity: 1 }}
                  exit={reducedMotion ? undefined : { x: 0, y: 0, opacity: 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 380,
                    damping: 26,
                    delay: reducedMotion ? 0 : idx * 0.02,
                  }}
                  onClick={() => {
                    item.onClick();
                    setOpen(false);
                  }}
                  className="glass-pill glass-focus pointer-events-auto absolute -left-4 -top-4 flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-primary)] shadow-lg transition hover:scale-110 hover:text-orange-400"
                >
                  {item.icon}
                </motion.button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setReportOpen(true);
                setOpen(false);
              }}
              title="Open Result Report"
              aria-label="Open Result Report"
              className="glass-pill glass-focus pointer-events-auto absolute left-[72px] top-[34px] flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium text-[var(--text-primary)] shadow-md hover:text-orange-400"
            >
              <ClipboardList className="h-3 w-3 text-orange-400" />
              Report
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Toggle Radial Quick Dial"
        title="Radial Quick Dial (Tools, Categories & Scope)"
        className={`glass-focus flex h-11 w-11 items-center justify-center rounded-full shadow-lg transition ${
          open ? 'glass-accent-btn rotate-45' : 'glass-pill text-[var(--text-primary)] hover:scale-105'
        }`}
      >
        {open ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4 text-orange-400" />}
      </button>
    </div>
  );
};
