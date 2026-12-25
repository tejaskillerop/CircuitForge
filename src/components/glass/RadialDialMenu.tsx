import React, { useEffect, useRef, useState } from 'react';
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
  Sliders,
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
 * Compact Plus (+) quick-action dial docked inside the left toolbar.
 * Uses GPU-only spring transforms (no flickering blurred arc or dotted line).
 */
export const RadialDialMenu: React.FC = () => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();

  const setActiveTool = useCircuitStore((s) => s.setActiveTool);
  const setShelfCategory = useUiStore((s) => s.setShelfCategory);
  const toggleScope = useUiStore((s) => s.toggleScope);
  const setReportOpen = useUiStore((s) => s.setReportOpen);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const items: RadialItem[] = [
    {
      id: 'select',
      label: 'Select (V)',
      angleDeg: -72,
      icon: <MousePointer2 className="h-3.5 w-3.5" />,
      onClick: () => setActiveTool('select'),
    },
    {
      id: 'wire',
      label: 'Wire (W)',
      angleDeg: -48,
      icon: <Cable className="h-3.5 w-3.5" />,
      onClick: () => setActiveTool('wire'),
    },
    {
      id: 'power',
      label: 'Power Parts',
      angleDeg: -24,
      icon: <BatteryCharging className="h-3.5 w-3.5" />,
      onClick: () => setShelfCategory('power'),
    },
    {
      id: 'input',
      label: 'Sensors',
      angleDeg: 0,
      icon: <Sliders className="h-3.5 w-3.5" />,
      onClick: () => setShelfCategory('input'),
    },
    {
      id: 'ic',
      label: 'ICs & Drivers',
      angleDeg: 24,
      icon: <Cpu className="h-3.5 w-3.5" />,
      onClick: () => setShelfCategory('ic'),
    },
    {
      id: 'brain',
      label: 'MCUs & Boards',
      angleDeg: 48,
      icon: <Radio className="h-3.5 w-3.5" />,
      onClick: () => setShelfCategory('brain'),
    },
    {
      id: 'scope',
      label: 'Waveform Scope (O)',
      angleDeg: 70,
      icon: <Activity className="h-3.5 w-3.5" />,
      onClick: () => toggleScope(),
    },
    {
      id: 'report',
      label: 'Result Report & BOM',
      angleDeg: 88,
      icon: <ClipboardList className="h-3.5 w-3.5" />,
      onClick: () => setReportOpen(true),
    },
  ];

  const radius = 84;

  return (
    <div ref={rootRef} className="relative z-40 select-none">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.78 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.78 }}
            transition={{ type: 'spring', stiffness: 440, damping: 30, mass: 0.75 }}
            className="pointer-events-none absolute left-1/2 top-1/2 origin-left"
          >
            {items.map((item) => {
              const rad = (item.angleDeg * Math.PI) / 180;
              const tx = Math.cos(rad) * radius;
              const ty = Math.sin(rad) * radius;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-label={item.label}
                  onClick={() => {
                    item.onClick();
                    setOpen(false);
                  }}
                  style={{
                    transform: `translate(${tx}px, ${ty}px) translate(-50%, -50%)`,
                    background: 'var(--popover-bg)',
                    borderColor: 'var(--popover-border)',
                  }}
                  className="glass-focus pointer-events-auto absolute left-0 top-0 flex h-8 w-8 items-center justify-center rounded-full border text-[var(--text-primary)] shadow-lg transition-transform hover:scale-110 hover:text-orange-400"
                >
                  {item.icon}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Toggle Radial Quick Dial"
        title="Quick Tools & Categories (+)"
        className={`glass-btn glass-focus flex h-9 w-9 items-center justify-center rounded-full transition-transform duration-200 ${
          open ? 'glass-accent-btn rotate-45' : 'hover:scale-105'
        }`}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
};
