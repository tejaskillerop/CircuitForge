import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { bomToCsv, buildCircuitReport } from '@/report/reportBuilder';
import { GlassPanel, GlassPillButton } from '@/components/glass/GlassPrimitives';

interface ResultReportModalProps {
  open: boolean;
  onClose: () => void;
}

export const ResultReportModal: React.FC<ResultReportModalProps> = ({ open, onClose }) => {
  const [copiedCsv, setCopiedCsv] = useState(false);

  const projectName = useCircuitStore((s) => s.projectName);
  const parts = useCircuitStore((s) => s.parts);
  const wires = useCircuitStore((s) => s.wires);
  const isRunning = useCircuitStore((s) => s.isRunning);
  const snapshot = useSimulationStore((s) => s.snapshot);
  const diagnostics = useSimulationStore((s) => s.diagnostics);
  const serialOutput = useSimulationStore((s) => s.serialOutput);

  const report = useMemo(
    () =>
      buildCircuitReport({
        parts,
        wires,
        snapshot,
        diagnostics,
        isRunning,
        serialOutput,
      }),
    [parts, wires, snapshot, diagnostics, isRunning, serialOutput]
  );

  const handleCopyCsv = async () => {
    const csv = bomToCsv(report);
    await navigator.clipboard?.writeText(csv);
    setCopiedCsv(true);
    setTimeout(() => setCopiedCsv(false), 1800);
  };

  const handleDownloadCsv = () => {
    const csv = bomToCsv(report);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName.toLowerCase().replace(/\s+/g, '-')}-bom.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.96, y: 12, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.96, y: 12, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl"
          >
            <GlassPanel
              ariaLabel="Circuit Result Report and Parts List"
              className="flex max-h-[88vh] flex-col overflow-hidden p-5 sm:p-6"
            >
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/20 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                        report.status === 'critical'
                          ? 'bg-rose-500 text-white'
                          : report.status === 'risky'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-teal-500 text-slate-950'
                      }`}
                    >
                      {report.status === 'critical'
                        ? 'Action Needed'
                        : report.status === 'risky'
                        ? 'Minor Warnings'
                        : report.status === 'empty'
                        ? 'Empty Canvas'
                        : 'Healthy Run'}
                    </span>
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      {projectName}
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-lg font-semibold text-[var(--text-primary)]">
                    Result Report &amp; Buyable Parts List
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{report.headline}</p>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close report"
                  className="glass-pill glass-focus flex h-9 w-9 items-center justify-center rounded-full"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="glass-scroll mt-4 flex-1 space-y-5 overflow-y-auto pr-1">
                {/* Summary Grid: What Worked & What Is Risky */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-teal-500/35 bg-teal-500/10 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-teal-900 dark:text-teal-200">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>What Worked</span>
                    </div>
                    {report.workedItems.length === 0 ? (
                      <p className="mt-2 text-xs text-[var(--text-secondary)]">
                        Press Run with a wired circuit to capture live behavior.
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-1.5 text-xs text-[var(--text-primary)]">
                        {report.workedItems.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-400" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div
                    className={`rounded-2xl border p-4 ${
                      report.riskyItems.length > 0
                        ? 'border-rose-500/35 bg-rose-500/10'
                        : 'border-white/25 bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                      <AlertTriangle className="h-4 w-4 text-amber-400" />
                      <span>What Is Risky ({report.riskyItems.length})</span>
                    </div>
                    {report.riskyItems.length === 0 ? (
                      <p className="mt-2 text-xs text-[var(--text-secondary)]">
                        No electrical hazards or overloads flagged.
                      </p>
                    ) : (
                      <div className="mt-2 space-y-2">
                        {report.riskyItems.map((r) => (
                          <div
                            key={r.id}
                            className="rounded-xl border border-white/20 bg-white/15 px-2.5 py-2 text-xs"
                          >
                            <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                              {r.severity === 'error' ? (
                                <AlertCircle className="h-3.5 w-3.5 text-rose-400" />
                              ) : (
                                <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                              )}
                              <span>{r.title}</span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                              {r.message}
                            </p>
                            <p className="mt-1 text-[11px] font-medium text-teal-900 dark:text-teal-200">
                              Fix: {r.fixHint}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Key Voltages & Currents */}
                {report.keyMeasurements.length > 0 && (
                  <div className="rounded-2xl border border-white/25 bg-white/10 p-4">
                    <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                      <Activity className="h-4 w-4 text-orange-400" />
                      <span>Key Voltages &amp; Currents</span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {report.keyMeasurements.map((m) => (
                        <div
                          key={m.instanceId}
                          className={`rounded-xl border px-3 py-2 text-xs ${
                            m.status === 'danger'
                              ? 'border-rose-500/45 bg-rose-500/15'
                              : m.status === 'warning'
                              ? 'border-amber-500/45 bg-amber-500/15'
                              : 'border-white/20 bg-white/10'
                          }`}
                        >
                          <div className="font-medium text-[var(--text-primary)]">{m.partName}</div>
                          <div className="mt-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                            {m.reading}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Buyable Parts List / BOM */}
                <div className="rounded-2xl border border-white/25 bg-white/10 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                      <ShoppingBag className="h-4 w-4 text-orange-400" />
                      <span>
                        Buyable Parts List ({report.totalComponentCount} items • Est. ${report.totalEstimatedCostUsd.toFixed(2)})
                      </span>
                    </div>
                    {report.partsList.length > 0 && (
                      <div className="flex items-center gap-2">
                        <GlassPillButton onClick={handleCopyCsv}>
                          {copiedCsv ? (
                            <>
                              <ClipboardCheck className="h-3.5 w-3.5 text-teal-400" />
                              Copied CSV
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy CSV
                            </>
                          )}
                        </GlassPillButton>
                        <GlassPillButton active onClick={handleDownloadCsv}>
                          <Download className="h-3.5 w-3.5" />
                          Export BOM
                        </GlassPillButton>
                      </div>
                    )}
                  </div>

                  {report.partsList.length === 0 ? (
                    <p className="text-xs text-[var(--text-secondary)]">
                      No physical parts on canvas yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-white/20 text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                            <th className="py-2 pr-3">Qty</th>
                            <th className="py-2 pr-3">Part</th>
                            <th className="py-2 pr-3">Part Number</th>
                            <th className="py-2 pr-3">Spec</th>
                            <th className="py-2 text-right">Est. Cost</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          {report.partsList.map((row) => (
                            <tr key={`${row.partNumber}-${row.valueLabel}`}>
                              <td className="py-2 pr-3 font-mono font-semibold text-[var(--text-primary)]">
                                {row.quantity}×
                              </td>
                              <td className="py-2 pr-3 font-medium text-[var(--text-primary)]">
                                {row.partName}
                              </td>
                              <td className="py-2 pr-3 font-mono text-[11px] text-teal-800 dark:text-teal-200">
                                {row.partNumber}
                              </td>
                              <td className="py-2 pr-3 font-mono text-[11px] text-[var(--text-secondary)]">
                                {row.valueLabel}
                              </td>
                              <td className="py-2 text-right font-mono text-[11px] text-[var(--text-primary)]">
                                ${row.lineTotalUsd.toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </GlassPanel>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
