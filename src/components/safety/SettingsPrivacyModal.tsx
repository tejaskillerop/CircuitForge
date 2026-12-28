import React from 'react';
import { ExternalLink, Gauge, HelpCircle, MessageSquarePlus, ShieldCheck, WifiOff, X } from 'lucide-react';
import { GlassCircleButton } from '@/components/glass/GlassPrimitives';
import {
  liteModeToPerformanceTier,
  PerformanceTier,
  useUiStore,
} from '@/state/useUiStore';

interface SettingsPrivacyModalProps {
  open: boolean;
  onClose: () => void;
  onOpenTour: () => void;
}

const FEEDBACK_ISSUE_URL =
  'https://github.com/OWNER/circuitforge/issues/new?title=' +
  encodeURIComponent('[Feedback] CircuitForge Beta') +
  '&body=' +
  encodeURIComponent(
    '### Circuit / Steps Tried\n\n### What Worked Well\n\n### What Felt Confusing or Broken\n\nBrowser: ' +
      (typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown')
  );

export const SettingsPrivacyModal: React.FC<SettingsPrivacyModalProps> = ({
  open,
  onClose,
  onOpenTour,
}) => {
  const liteMode = useUiStore((s) => s.liteMode);
  const autoLiteActive = useUiStore((s) => s.autoLiteActive);
  const setPerformanceTier = useUiStore((s) => s.setPerformanceTier);
  const autoOpenInspectorOnSelect = useUiStore((s) => s.autoOpenInspectorOnSelect);
  const setAutoOpenInspectorOnSelect = useUiStore((s) => s.setAutoOpenInspectorOnSelect);
  const realWorldMode = useUiStore((s) => s.realWorldMode);
  const setRealWorldMode = useUiStore((s) => s.setRealWorldMode);

  if (!open) return null;

  const speechSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const activeTier = liteModeToPerformanceTier(liteMode);
  const options: Array<{ id: PerformanceTier; label: string; hint: string }> = [
    { id: 'auto', label: 'Auto', hint: 'Drops blur if <44 fps' },
    { id: 'high', label: 'High', hint: 'Full glass, glow & 3D' },
    { id: 'lite', label: 'Lite', hint: 'Best for older laptops' },
  ];

  return (
    <div
      role="dialog"
      aria-label="Performance, Privacy & Help"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div className="glass-popover w-full max-w-lg space-y-4 p-5">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--glass-border)] pb-3">
          <div className="flex items-center gap-2">
            <Gauge className="h-4.5 w-4.5 text-orange-400" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Performance, Privacy &amp; Help
            </h2>
          </div>
          <GlassCircleButton label="Close settings" onClick={onClose}>
            <X className="h-4 w-4" />
          </GlassCircleButton>
        </div>

        {/* Performance */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Performance
            </span>
            <span
              data-testid="perf-status-badge"
              className="rounded-full border border-[var(--glass-border)] bg-[var(--pill-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]"
            >
              {activeTier === 'lite' || (activeTier === 'auto' && autoLiteActive)
                ? 'Lite Active'
                : 'High Quality'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {options.map((opt) => {
              const active = activeTier === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`perf-tier-${opt.id}`}
                  onClick={() => setPerformanceTier(opt.id)}
                  className={`glass-focus rounded-xl border px-2.5 py-2 text-left transition ${
                    active
                      ? 'glass-accent-btn font-semibold'
                      : 'border-[var(--glass-border)] bg-[var(--pill-bg)] text-[var(--text-primary)] hover:bg-[var(--pill-hover)]'
                  }`}
                >
                  <div className="text-xs">{opt.label}</div>
                  <div className={`text-[10px] ${active ? 'text-white/85' : 'text-[var(--text-muted)]'}`}>
                    {opt.hint}
                  </div>
                </button>
              );
            })}
          </div>

          <label className="mt-2 flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--pill-bg)] px-3 py-2 text-xs text-[var(--text-primary)]">
            <span>Auto-open Info panel when selecting a part</span>
            <input
              type="checkbox"
              aria-label="Auto-open Info panel when selecting a part"
              checked={autoOpenInspectorOnSelect}
              onChange={(e) => setAutoOpenInspectorOnSelect(e.target.checked)}
              className="h-4 w-4 accent-orange-500"
            />
          </label>

          <label className="mt-2 flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--pill-bg)] px-3 py-2 text-xs text-[var(--text-primary)]">
            <span>
              Real world mode{' '}
              <span className="text-[10px] text-[var(--text-muted)]">
                (sensor noise &amp; thermal drift)
              </span>
            </span>
            <input
              type="checkbox"
              data-testid="real-world-mode-toggle"
              aria-label="Real world mode (sensor noise and drift)"
              checked={realWorldMode}
              onChange={(e) => setRealWorldMode(e.target.checked)}
              className="h-4 w-4 accent-orange-500"
            />
          </label>
        </section>

        {/* Privacy & Offline */}
        <section className="space-y-2 rounded-2xl border border-[var(--glass-border)] bg-[var(--pill-bg)] p-3.5 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
            <ShieldCheck className="h-4 w-4 text-teal-400" />
            <span>Privacy &amp; Offline Guarantee</span>
          </div>
          <p className="leading-relaxed">
            No circuit data or sketches leave your browser except questions you ask Sparky over
            our privacy-safe proxy (zero personal logs) or your optional own key.
          </p>
          <div className="flex items-start gap-2 pt-1 text-[11px] text-[var(--text-muted)]">
            <WifiOff className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Simulator, 169 parts, and Arduino execution work offline after first visit. Sparky
              automatically falls back to offline basic checks whenever you have no connection.
            </span>
          </div>
          {!speechSupported && (
            <p className="text-[11px] text-amber-400">
              Note: Browser voice input is unavailable in this browser; text chat &amp; all circuit
              features work normally.
            </p>
          )}
        </section>

        {/* Tour & Feedback */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenTour();
            }}
            className="glass-btn glass-focus inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Replay Welcome Tour</span>
          </button>

          <a
            href={FEEDBACK_ISSUE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-accent-btn glass-focus inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            <span>Send Feedback (GitHub)</span>
            <ExternalLink className="h-3 w-3 opacity-85" />
          </a>
        </div>
      </div>
    </div>
  );
};
