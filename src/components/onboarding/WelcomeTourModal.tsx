import React, { useState } from 'react';
import { Cable, Check, ChevronRight, Code2, Cpu, Play, ShieldCheck, X } from 'lucide-react';
import { GlassCircleButton } from '@/components/glass/GlassPrimitives';

export const TOUR_STORAGE_KEY = 'circuitforge_tour_seen_v1';

interface WelcomeTourModalProps {
  open: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    title: '1. Pick & Wire Any Part',
    icon: Cable,
    body: 'Browse 169 datasheet-backed components on the left shelf, star your favorites, and click any orange pin ring to draw crisp color-coded wires.',
  },
  {
    title: '2. Press RUN for Real Physics',
    icon: Play,
    body: 'Hit the orange RUN toggle to solve voltages and currents live in a Web Worker. LEDs glow with real current and warn before burning out.',
  },
  {
    title: '3. Code, Scope & Smart Checker',
    icon: Code2,
    body: 'Open the Monaco Arduino editor, Serial Monitor, or Waveform Scope from the bottom dock. The Smart Checker flags wiring mistakes in plain English.',
  },
  {
    title: '4. Private, Fast & Offline-Ready',
    icon: ShieldCheck,
    body: 'Your circuits stay in your browser and load offline after the first visit. Sparky AI works right away over our secure proxy, with offline basic checks as backup.',
  },
];

export const WelcomeTourModal: React.FC<WelcomeTourModalProps> = ({ open, onClose }) => {
  const [stepIndex, setStepIndex] = useState(0);

  if (!open) return null;

  const step = STEPS[stepIndex];
  const Icon = step.icon;
  const isLast = stepIndex === STEPS.length - 1;

  const finishTour = () => {
    try {
      window.localStorage.setItem(TOUR_STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setStepIndex(0);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-label="Welcome to CircuitForge"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div className="glass-popover w-full max-w-md overflow-hidden p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full text-white shadow"
              style={{ background: 'var(--accent-gradient)' }}
            >
              <Cpu className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Welcome to CircuitForge
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Quick 4-step tour • Step {stepIndex + 1} of {STEPS.length}
              </p>
            </div>
          </div>
          <GlassCircleButton label="Skip welcome tour" onClick={finishTour}>
            <X className="h-4 w-4" />
          </GlassCircleButton>
        </div>

        <div className="mb-4 rounded-2xl border border-[var(--glass-border)] bg-[var(--pill-bg)] p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <Icon className="h-4 w-4 text-orange-400" />
            <span>{step.title}</span>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{step.body}</p>
        </div>

        <div className="mb-4 flex items-center justify-center gap-1.5">
          {STEPS.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              aria-label={`Go to step ${idx + 1}`}
              onClick={() => setStepIndex(idx)}
              className={`h-2 rounded-full transition-all ${
                idx === stepIndex ? 'w-6 bg-orange-500' : 'w-2 bg-slate-400/50'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={finishTour}
            className="glass-btn glass-focus rounded-full px-3.5 py-1.5 text-xs font-medium"
          >
            Skip Tour
          </button>
          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="glass-btn glass-focus rounded-full px-3.5 py-1.5 text-xs font-medium"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => (isLast ? finishTour() : setStepIndex((i) => i + 1))}
              className="glass-accent-btn glass-focus inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold"
            >
              {isLast ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Start Building</span>
                </>
              ) : (
                <>
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
