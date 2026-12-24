import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Cpu, Layers, Play, Sparkles, X } from 'lucide-react';
import { MAJOR_EXAMPLES, MINOR_EXAMPLES, StarterExample } from '@/examples';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { GlassPanel, GlassPillButton } from '@/components/glass/GlassPrimitives';

interface LandingGalleryModalProps {
  open: boolean;
  onClose: () => void;
}

export const LandingGalleryModal: React.FC<LandingGalleryModalProps> = ({ open, onClose }) => {
  const [tier, setTier] = useState<'major' | 'minor'>('major');
  const loadProject = useCircuitStore((s) => s.loadProject);
  const resetViewport = useCircuitStore((s) => s.resetViewport);
  const setSerialOpen = useSimulationStore((s) => s.setSerialOpen);
  const compileAndUpload = useSimulationStore((s) => s.compileAndUpload);

  const examples = tier === 'major' ? MAJOR_EXAMPLES : MINOR_EXAMPLES;

  const handleOpenExample = (ex: StarterExample) => {
    loadProject(ex.project, false);
    resetViewport();
    setSerialOpen(Boolean(ex.openSerialOnLoad));
    onClose();
    setTimeout(() => compileAndUpload(true), 0);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.96, y: 12, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.96, y: 12, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl"
          >
            <GlassPanel
              ariaLabel="CircuitForge Landing and Public Gallery"
              className="flex max-h-[88vh] flex-col overflow-hidden p-5 sm:p-6"
            >
              {/* Hero Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/20 pb-4">
                <div className="max-w-2xl">
                  <div className="flex items-center gap-2">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-full text-white"
                      style={{ background: 'var(--accent-gradient)', boxShadow: 'var(--accent-glow)' }}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-orange-700 dark:text-orange-300">
                      Open-Source Browser ECE Workbench
                    </span>
                  </div>
                  <h1 className="mt-2 text-2xl font-light tracking-tight text-[var(--text-primary)]">
                    CircuitForge Public Gallery &amp; Starter Hub
                  </h1>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    Real Ohm&apos;s &amp; Kirchhoff&apos;s DC simulation, avr8js ATmega328P sketch execution, datasheet-audited pinouts across 27 components, and AI mentor Sparky — running 100% locally in your browser.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <GlassPillButton active onClick={onClose}>
                    Blank Workbench
                  </GlassPillButton>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close gallery"
                    className="glass-pill glass-focus flex h-9 w-9 items-center justify-center rounded-full"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Tier Filter Pills */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex rounded-full border border-white/30 bg-white/15 p-1">
                  <button
                    type="button"
                    onClick={() => setTier('major')}
                    className={`glass-focus flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                      tier === 'major'
                        ? 'glass-accent-btn'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Major Builds ({MAJOR_EXAMPLES.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTier('minor')}
                    className={`glass-focus flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                      tier === 'minor'
                        ? 'glass-accent-btn'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Cpu className="h-3.5 w-3.5" />
                    Minor Lab Circuits ({MINOR_EXAMPLES.length})
                  </button>
                </div>
                <span className="text-[11px] text-[var(--text-muted)]">
                  Click any build to load &amp; simulate immediately
                </span>
              </div>

              {/* Gallery Grid */}
              <div className="glass-scroll mt-4 grid flex-1 gap-3.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                {examples.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex flex-col justify-between rounded-2xl border border-white/25 bg-white/15 p-4 transition hover:border-orange-400/55 hover:bg-white/20"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full border border-white/25 bg-white/20 px-2.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                          {ex.categoryTag}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          {ex.project.parts.length} parts • {ex.project.wires.length} wires
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
                        {ex.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {ex.subtitle}
                      </p>
                      {ex.modelNote && (
                        <p className="mt-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[10px] leading-relaxed text-[var(--text-secondary)]">
                          {ex.modelNote}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenExample(ex)}
                      className="glass-accent-btn glass-focus mt-3 flex w-full items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Open &amp; Run
                    </button>
                  </div>
                ))}
              </div>
            </GlassPanel>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
