import React, { useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Cpu,
  Hammer,
  Lightbulb,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  applyFollowUpAction,
  executeBuilderPlan,
  planProjectIdea,
  synthesizeOfflinePlan,
} from '@/mentor/builderPlanner';
import {
  BuilderExecutionReport,
  BuilderFollowUpId,
  BuilderPlan,
  BuilderProgressEvent,
  BuilderQuestion,
} from '@/mentor/builderTypes';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { sparkyVoice } from '@/mentor/voiceEngine';

const SAMPLE_IDEAS = [
  { label: 'Night light', prompt: '9V battery night light' },
  { label: 'Temp alarm', prompt: 'Arduino temperature alarm' },
  { label: 'Servo gate', prompt: 'Arduino touchless servo gate' },
  { label: 'Plant alert', prompt: 'Arduino plant watering alarm' },
];

export const SparkyBuilderView: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const existingPartsCount = useCircuitStore((s) => s.parts.length);
  const existingWiresCount = useCircuitStore((s) => s.wires.length);
  const undo = useCircuitStore((s) => s.undo);
  const canUndo = useCircuitStore((s) => s.past.length > 0);
  const setCodeDrawerOpen = useSimulationStore((s) => s.setCodeDrawerOpen);

  const [ideaInput, setIdeaInput] = useState('');
  const [activeIdea, setActiveIdea] = useState('');
  const [phase, setPhase] = useState<
    'idle' | 'planning' | 'clarify' | 'refuse' | 'preview' | 'building' | 'report'
  >('idle');
  const [refusal, setRefusal] = useState<{ reason: string; lawNote: string } | null>(null);
  const [clarifyIntro, setClarifyIntro] = useState('');
  const [questions, setQuestions] = useState<BuilderQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [plan, setPlan] = useState<BuilderPlan | null>(null);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);
  const [progress, setProgress] = useState<BuilderProgressEvent | null>(null);
  const [report, setReport] = useState<BuilderExecutionReport | null>(null);
  const [explainText, setExplainText] = useState<string | null>(null);

  const submitIdea = async (
    rawIdea: string,
    clarificationAnswers: Record<string, string> = {}
  ) => {
    const trimmed = rawIdea.trim();
    if (!trimmed) return;
    setActiveIdea(trimmed);
    setConfirmReplaceOpen(false);
    setExplainText(null);
    setReport(null);
    setPhase('planning');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('circuitforge:sparky-signal', { detail: { type: 'thinking-start' } })
      );
    }

    const outcome = await planProjectIdea(trimmed, clarificationAnswers);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('circuitforge:sparky-signal', { detail: { type: 'thinking-end' } })
      );
    }
    if (outcome.status === 'refuse') {
      setRefusal({ reason: outcome.reason, lawNote: outcome.lawNote });
      setPhase('refuse');
      return;
    }
    if (outcome.status === 'clarify') {
      setClarifyIntro(outcome.intro);
      setQuestions(outcome.questions);
      setAnswers({});
      setPhase('clarify');
      return;
    }

    setPlan(outcome.plan);
    setPhase('preview');
  };

  const runBuild = async (planToBuild: BuilderPlan, bypassReplacePrompt = false) => {
    if (!bypassReplacePrompt && (existingPartsCount > 0 || existingWiresCount > 0)) {
      setConfirmReplaceOpen(true);
      return;
    }

    setConfirmReplaceOpen(false);
    setPhase('building');
    let lastNarratedPhase = '';
    const result = await executeBuilderPlan(planToBuild, {
      stepDelayMs: reducedMotion ? 0 : 120,
      onProgress: (ev) => {
        setProgress(ev);
        if (ev.phase !== lastNarratedPhase && ev.phase !== 'done') {
          lastNarratedPhase = ev.phase;
          const shortNarration = ev.stepLabel.split(':')[0]?.trim() || ev.stepLabel;
          sparkyVoice.speak(shortNarration, {
            category: 'builder',
            maxSentences: 1,
            interrupt: false,
          });
        }
      },
    });
    setReport(result);
    setPhase('report');
    if (result.success) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('circuitforge:sparky-signal', { detail: { type: 'build-finished' } })
        );
      }
      const topMetric = result.measuredReadings[0] ? ` First reading: ${result.measuredReadings[0]}.` : '';
      sparkyVoice.speak(
        `Done! ${result.projectName} is ready with ${result.errorCount} errors.${topMetric}`,
        { category: 'builder', maxSentences: 2, interrupt: true }
      );
    }
  };

  const handleFollowUp = async (followUpId: BuilderFollowUpId) => {
    setExplainText(null);
    if (followUpId === 'explain-circuit') {
      const res = await applyFollowUpAction('explain-circuit');
      if ('explainText' in res) {
        setExplainText(res.explainText);
      }
      return;
    }
    setPhase('building');
    setProgress({
      phase: 'tidying',
      stepLabel: 'Updating existing build cleanly...',
      currentStep: 1,
      totalSteps: 2,
    });
    const res = await applyFollowUpAction(followUpId);
    if ('success' in res) {
      setReport(res);
    }
    setPhase('report');
  };

  const handleUndoBuild = () => {
    undo();
    useSimulationStore.getState().recompute();
    setPhase('idle');
    setPlan(null);
    setReport(null);
    setExplainText(null);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden">
      {/* Idea Input + Sample Chips */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitIdea(ideaInput);
        }}
        className="flex items-center gap-1.5"
      >
        <input
          type="text"
          value={ideaInput}
          onChange={(e) => setIdeaInput(e.target.value)}
          placeholder="Describe a small circuit idea (e.g. night light)..."
          aria-label="Describe project idea for Sparky Builder"
          className="glass-focus min-w-0 flex-1 rounded-full border border-white/40 bg-white/30 px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
        />
        <button
          type="submit"
          disabled={!ideaInput.trim() || phase === 'planning' || phase === 'building'}
          className="glass-accent-btn glass-focus inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
        >
          <Hammer className="h-3.5 w-3.5" />
          <span>Plan</span>
        </button>
      </form>

      <div className="flex flex-wrap gap-1">
        {SAMPLE_IDEAS.map((sample) => (
          <button
            key={sample.label}
            type="button"
            disabled={phase === 'planning' || phase === 'building'}
            onClick={() => {
              setIdeaInput(sample.prompt);
              void submitIdea(sample.prompt);
            }}
            className="glass-btn rounded-full px-2.5 py-0.5 text-[10px] font-medium"
          >
            <Sparkles className="mr-1 inline h-2.5 w-2.5 text-orange-500" />
            {sample.label}
          </button>
        ))}
      </div>

      {/* Scrollable Builder Body */}
      <div className="glass-scroll min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1 text-xs">
        {phase === 'idle' && (
          <div className="rounded-2xl border border-white/35 bg-white/40 p-3 text-[11px] leading-relaxed text-[var(--text-secondary)] dark:bg-slate-900/60">
            <p className="font-semibold text-[var(--text-primary)]">
              Sparky Builder • Agent Mode
            </p>
            <p className="mt-1">
              Type an idea above and I will ask quick questions if needed, propose verified parts &amp; pins from our 169-part library, build step-by-step on your grid, run Tidy, upload Arduino code, and self-check every current!
            </p>
            <p className="mt-1.5 text-[10px] opacity-85">
              Low-voltage DC only (USB 5V, 3.3V logic, or ≤24V batteries). Up to 12 parts per build.
            </p>
          </div>
        )}

        {phase === 'planning' && (
          <div className="flex items-center gap-2 rounded-2xl border border-white/35 bg-white/45 p-3 text-[11px] text-[var(--text-primary)] dark:bg-slate-900/65">
            <Loader2 className="h-4 w-4 animate-spin text-orange-500" />
            <span>Planning verified parts and pins for “{activeIdea}”...</span>
          </div>
        )}

        {phase === 'refuse' && refusal && (
          <div className="rounded-2xl border border-rose-500/45 bg-rose-500/15 p-3 text-[11px] text-[var(--text-primary)]">
            <div className="flex items-center gap-1.5 font-semibold text-rose-700 dark:text-rose-300">
              <ShieldAlert className="h-4 w-4" />
              <span>Low-Voltage Safety Limit</span>
            </div>
            <p className="mt-1 leading-relaxed">{refusal.reason}</p>
            <p className="mt-1.5 text-[10px] opacity-85">{refusal.lawNote}</p>
          </div>
        )}

        {phase === 'clarify' && (
          <div className="space-y-2.5 rounded-2xl border border-white/35 bg-white/45 p-3 text-[11px] dark:bg-slate-900/65">
            <p className="font-semibold text-[var(--text-primary)]">{clarifyIntro}</p>
            {questions.map((q) => (
              <div key={q.id} className="space-y-1.5">
                <p className="text-[var(--text-secondary)]">{q.question}</p>
                <div className="flex flex-wrap gap-1.5">
                  {q.options.map((opt) => {
                    const picked = answers[q.id] === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-medium transition ${
                          picked ? 'glass-accent-btn' : 'glass-btn'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => void submitIdea(activeIdea, answers)}
                className="glass-accent-btn rounded-full px-3 py-1 text-[11px] font-semibold"
              >
                Show Plan →
              </button>
              <button
                type="button"
                onClick={() => {
                  const fallback = synthesizeOfflinePlan(activeIdea, answers);
                  setPlan(fallback);
                  setPhase('preview');
                }}
                className="glass-btn rounded-full px-3 py-1 text-[11px]"
              >
                Use Smart Defaults
              </button>
            </div>
          </div>
        )}

        {phase === 'preview' && plan && (
          <div className="space-y-2.5 rounded-2xl border border-white/40 bg-white/45 p-3 dark:bg-slate-900/70">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold text-[var(--text-primary)]">
                  {plan.projectName}
                </h4>
                <p className="text-[10px] text-[var(--text-secondary)]">
                  {plan.powerSummary} • {plan.boardSummary}
                </p>
              </div>
              <span className="rounded-full border border-teal-500/40 bg-teal-500/15 px-2 py-0.5 text-[10px] font-medium text-teal-900 dark:text-teal-200">
                {plan.source === 'cloud' ? 'Cloud Plan' : 'Verified Blueprint'}
              </span>
            </div>

            {plan.fallbackNotice && (
              <p className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-2.5 py-1.5 text-[10px] text-[var(--text-secondary)]">
                {plan.fallbackNotice}
              </p>
            )}

            <p className="text-[11px] leading-snug text-[var(--text-secondary)]">{plan.summary}</p>

            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Planned Parts ({plan.parts.length}) &amp; Why Each Is Here
              </div>
              {plan.parts.map((part) => (
                <div
                  key={part.refId}
                  className="rounded-xl border border-white/25 bg-white/30 px-2.5 py-1.5 text-[11px] dark:bg-black/25"
                >
                  <div className="flex items-center justify-between gap-2 font-medium text-[var(--text-primary)]">
                    <span>
                      <code>{part.partId}</code>
                      {part.props && Object.keys(part.props).length > 0 && (
                        <span className="ml-1.5 font-mono text-[10px] opacity-80">
                          ({Object.entries(part.props)
                            .map(([k, v]) => `${k}=${String(v)}`)
                            .join(', ')})
                        </span>
                      )}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-[var(--text-secondary)]">{part.why}</p>
                  <p className="mt-0.5 text-[10px] text-teal-800 dark:text-teal-300">
                    Rule: {part.lawNote}
                  </p>
                </div>
              ))}
            </div>

            {plan.arduinoCode && (
              <div className="flex items-center gap-1.5 rounded-xl border border-orange-400/30 bg-orange-500/10 px-2.5 py-1.5 text-[10px] text-[var(--text-primary)]">
                <Cpu className="h-3.5 w-3.5 shrink-0 text-orange-500" />
                <span>Includes an Arduino sketch that will be uploaded &amp; compiled automatically.</span>
              </div>
            )}

            {confirmReplaceOpen ? (
              <div className="space-y-2 rounded-xl border border-amber-500/45 bg-amber-500/15 p-2.5 text-[11px]">
                <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                  <span>
                    Replace your {existingPartsCount} existing part{existingPartsCount === 1 ? '' : 's'}?
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void runBuild(plan, true)}
                    className="glass-accent-btn rounded-full px-3 py-1 text-[11px] font-semibold"
                  >
                    Replace &amp; Build
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReplaceOpen(false)}
                    className="glass-btn rounded-full px-3 py-1 text-[11px]"
                  >
                    Keep My Parts
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void runBuild(plan, false)}
                  className="glass-accent-btn inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[11px] font-semibold"
                >
                  <Hammer className="h-3.5 w-3.5" />
                  <span>Approve &amp; Build</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlan(null);
                    setPhase('idle');
                  }}
                  className="glass-btn inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px]"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Reject</span>
                </button>
              </div>
            )}
          </div>
        )}

        {phase === 'building' && (
          <div className="space-y-2 rounded-2xl border border-white/35 bg-white/45 p-3 text-[11px] dark:bg-slate-900/65">
            <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
              <Loader2 className="h-4 w-4 animate-spin text-orange-500" />
              <span>Building circuit step by step...</span>
            </div>
            {progress && (
              <>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/15">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, Math.round((progress.currentStep / progress.totalSteps) * 100))}%`,
                      background: 'var(--accent-gradient)',
                    }}
                  />
                </div>
                <p className="text-[var(--text-secondary)]">{progress.stepLabel}</p>
              </>
            )}
          </div>
        )}

        {phase === 'report' && report && (
          <div className="space-y-2.5 rounded-2xl border border-white/40 bg-white/45 p-3 text-[11px] dark:bg-slate-900/70">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <CheckCircle2 className="h-4 w-4 text-teal-500" />
                <span>{report.projectName} Ready</span>
              </div>
              <span className="rounded-full border border-teal-500/40 bg-teal-500/15 px-2 py-0.5 text-[10px] font-medium text-teal-900 dark:text-teal-200">
                {report.errorCount} errors • {report.warningCount} warnings
              </span>
            </div>

            {report.repairedChanges.length > 0 && (
              <div className="space-y-1 rounded-xl border border-amber-400/35 bg-amber-500/10 p-2">
                <div className="flex items-center gap-1 font-semibold text-amber-900 dark:text-amber-200">
                  <Wrench className="h-3 w-3" />
                  <span>Self-Check Adjustments</span>
                </div>
                {report.repairedChanges.map((item, idx) => (
                  <p key={idx} className="text-[10px] text-[var(--text-secondary)]">
                    • {item}
                  </p>
                ))}
              </div>
            )}

            {report.measuredReadings.length > 0 && (
              <div className="space-y-1 rounded-xl border border-white/30 bg-white/30 p-2 dark:bg-black/25">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Live Measured Readings
                </div>
                {report.measuredReadings.map((line, i) => (
                  <p key={i} className="font-mono text-[10px] text-[var(--text-primary)]">
                    • {line}
                  </p>
                ))}
              </div>
            )}

            {report.arduinoLoaded && report.codeExplanation && (
              <div className="space-y-1 rounded-xl border border-orange-400/30 bg-orange-500/10 p-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Arduino Sketch Uploaded
                  </span>
                  <button
                    type="button"
                    onClick={() => setCodeDrawerOpen(true)}
                    className="glass-btn inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
                  >
                    <Code2 className="h-3 w-3 text-orange-500" />
                    <span>Open Code</span>
                  </button>
                </div>
                <p className="text-[10px] text-[var(--text-secondary)]">{report.codeExplanation}</p>
              </div>
            )}

            {explainText && (
              <div className="rounded-xl border border-teal-500/35 bg-teal-500/10 p-2 text-[10px] whitespace-pre-line text-[var(--text-primary)]">
                {explainText}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 pt-1">
              {report.followUps.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => void handleFollowUp(f.id)}
                  title={f.description}
                  className="glass-btn inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium"
                >
                  <Lightbulb className="h-2.5 w-2.5 text-orange-500" />
                  <span>{f.label}</span>
                </button>
              ))}

              {canUndo && (
                <button
                  type="button"
                  onClick={handleUndoBuild}
                  className="glass-btn inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium"
                >
                  <RotateCcw className="h-2.5 w-2.5" />
                  <span>Undo Build</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
