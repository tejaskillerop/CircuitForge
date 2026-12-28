import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Info,
  RotateCw,
  Trash2,
  X,
} from 'lucide-react';
import { BACKDROP_THEMES } from '@/app/themes';
import {
  getPartDefinition,
  getPartModelQuality,
  getPartSubcategory,
  MODEL_QUALITY_META,
} from '@/parts/registry';
import { formatBreadboardHoleLabel, isBreadboardPartId } from '@/parts/definitions/breadboard';
import { CATEGORY_META, WireEndpoint } from '@/parts/types';
import { useCircuitStore, WIRE_COLORS } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { useUiStore } from '@/state/useUiStore';
import { computeTidyLayout } from '@/utils/tidyLayout';
import { formatCurrent, formatPower, formatVoltage } from '@/engine/mnaSolver';
import { SENSOR_PROPERTY_KEYS } from '@/utils/sensorRealWorld';
import { GlassCircleButton, GlassPillButton } from '@/components/glass/GlassPrimitives';
import { DotMatrixTelemetry } from '@/components/telemetry/DotMatrixWidgets';
import { CapacitorCodePicker, ResistorValuePicker } from './PassiveValuePicker';
import { PinoutDiagramView } from './PinoutDiagramView';

const RESEARCH_NOTE_LOADERS = import.meta.glob('../../../docs/parts-research/*.md', {
  query: '?raw',
  import: 'default',
}) as Record<string, () => Promise<string>>;

function parseResearchUrl(md: string): string | null {
  const match = /https?:\/\/[^\s)>]+/.exec(md);
  return match ? match[0] : null;
}

export const RightInspector: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const [showResearchNote, setShowResearchNote] = useState(false);
  const [researchNoteText, setResearchNoteText] = useState<string | null>(null);
  const [researchNoteUrl, setResearchNoteUrl] = useState<string | null>(null);
  const isInspectorOpen = useUiStore((s) => s.isInspectorOpen);
  const toggleInspector = useUiStore((s) => s.toggleInspector);
  const setInspectorOpen = useUiStore((s) => s.setInspectorOpen);
  const tab = useUiStore((s) => s.inspectorTab);
  const setTab = useUiStore((s) => s.setInspectorTab);
  const realWorldMode = useUiStore((s) => s.realWorldMode);
  const setRealWorldMode = useUiStore((s) => s.setRealWorldMode);

  const parts = useCircuitStore((s) => s.parts);
  const wires = useCircuitStore((s) => s.wires);
  const selectedPartIds = useCircuitStore((s) => s.selectedPartIds);
  const selectedWireId = useCircuitStore((s) => s.selectedWireId);
  const selectedWireIds = useCircuitStore((s) => s.selectedWireIds);
  const isRunning = useCircuitStore((s) => s.isRunning);
  const backdrop = useCircuitStore((s) => s.backdrop);
  const lastSavedAt = useCircuitStore((s) => s.lastSavedAt);

  const snapshot = useSimulationStore((s) => s.snapshot);
  const diagnostics = useSimulationStore((s) => s.diagnostics);
  const serialOutput = useSimulationStore((s) => s.serialOutput);
  const highlightedDiagnosticId = useSimulationStore((s) => s.highlightedDiagnosticId);
  const setHighlightedDiagnostic = useSimulationStore((s) => s.setHighlightedDiagnostic);

  const updatePartProps = useCircuitStore((s) => s.updatePartProps);
  const rotateSelected = useCircuitStore((s) => s.rotateSelected);
  const deleteSelected = useCircuitStore((s) => s.deleteSelected);
  const setWireInstanceColor = useCircuitStore((s) => s.setWireInstanceColor);
  const setWiresColor = useCircuitStore((s) => s.setWiresColor);
  const setWireLabel = useCircuitStore((s) => s.setWireLabel);
  const applyTidySnapshot = useCircuitStore((s) => s.applyTidySnapshot);
  const gridSnap = useCircuitStore((s) => s.gridSnap);
  const selectPart = useCircuitStore((s) => s.selectPart);

  const selectedPart =
    selectedPartIds.length === 1 && selectedWireIds.length === 0
      ? parts.find((p) => p.instanceId === selectedPartIds[0])
      : undefined;
  const selectedPartDef = selectedPart ? getPartDefinition(selectedPart.partId) : undefined;
  const selectedWire =
    selectedWireId && selectedPartIds.length === 0
      ? wires.find((w) => w.id === selectedWireId)
      : undefined;
  const isMultiSelection =
    selectedPartIds.length > 1 ||
    selectedWireIds.length > 1 ||
    (selectedPartIds.length > 0 && selectedWireIds.length > 0);

  const formatEndpoint = (ep: WireEndpoint): string => {
    const p = parts.find((item) => item.instanceId === ep.partInstanceId);
    if (!p) return ep.pinId;
    if (isBreadboardPartId(p.partId)) {
      return formatBreadboardHoleLabel(p, ep.pinId, true);
    }
    const d = getPartDefinition(p.partId);
    const pin = d?.pins.find((candidate) => candidate.id === ep.pinId);
    return `${d?.name ?? p.partId} · ${pin?.shortLabel ?? pin?.id ?? ep.pinId}`;
  };

  const selectedRuntime = selectedPart ? snapshot?.partStates[selectedPart.instanceId] : undefined;
  const selectedWireMetrics = selectedWire ? snapshot?.wireMetrics[selectedWire.id] : undefined;

  useEffect(() => {
    setShowResearchNote(false);
    setResearchNoteText(null);
    setResearchNoteUrl(null);
    if (!selectedPartDef) return;
    const slug = selectedPartDef.researchNoteSlug ?? selectedPartDef.id;
    const key = Object.keys(RESEARCH_NOTE_LOADERS).find((k) => k.endsWith(`/${slug}.md`));
    if (!key) return;
    let cancelled = false;
    void RESEARCH_NOTE_LOADERS[key]().then((md) => {
      if (cancelled) return;
      setResearchNoteText(md);
      setResearchNoteUrl(selectedPartDef.datasheetUrl ?? parseResearchUrl(md));
    });
    return () => {
      cancelled = true;
    };
  }, [selectedPartDef]);

  const errorCount = diagnostics.filter((d) => d.severity === 'error').length;
  const warningCount = diagnostics.filter((d) => d.severity === 'warning').length;

  return (
    <>
      {/* Floating Right Info Toggle Button (always visible when panel is closed; closes on re-click) */}
      {!isInspectorOpen && (
        <button
          type="button"
          onClick={toggleInspector}
          aria-expanded={false}
          aria-label="Open Info & Checker panel (I)"
          title="Inspector & Smart Checker (I)"
          className="glass-btn glass-focus absolute right-3.5 top-3.5 z-30 flex h-9 w-9 items-center justify-center rounded-full shadow-lg"
        >
          <Info className="h-4 w-4" />
          {diagnostics.length > 0 && (
            <span
              className={`absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 font-mono text-[9.5px] font-bold shadow ${
                errorCount > 0
                  ? 'bg-rose-500 text-white'
                  : 'bg-amber-400 text-slate-950'
              }`}
            >
              {diagnostics.length}
            </span>
          )}
        </button>
      )}

      {/* On-Demand Floating Inspector & Smart Checker Panel */}
      <AnimatePresence>
        {isInspectorOpen && (
          <motion.aside
            aria-label="Inspector and Smart Checker"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 20 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="glass-popover absolute bottom-0 right-0 top-0 z-30 flex w-[272px] flex-col overflow-hidden p-3.5 shadow-2xl sm:w-[304px] lg:p-4"
          >
            {/* Tab Header + Close/Info Toggle */}
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex rounded-full border border-white/30 bg-white/15 p-0.5">
                <button
                  type="button"
                  onClick={() => setTab('inspector')}
                  className={`glass-focus rounded-full px-3 py-1 text-xs font-medium transition ${
                    tab === 'inspector'
                      ? 'glass-accent-btn'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Inspector
                </button>
                <button
                  type="button"
                  onClick={() => setTab('checker')}
                  className={`glass-focus flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                    tab === 'checker'
                      ? 'glass-accent-btn'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>Checker</span>
                  {diagnostics.length > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] font-bold ${
                        errorCount > 0
                          ? 'bg-rose-500 text-white'
                          : 'bg-amber-500 text-slate-950'
                      }`}
                    >
                      {diagnostics.length}
                    </span>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {lastSavedAt && (
                  <span className="hidden font-mono text-[10px] text-[var(--text-muted)] sm:inline">
                    Saved
                  </span>
                )}
                <GlassCircleButton
                  label="Close Info panel (I)"
                  onClick={() => setInspectorOpen(false)}
                >
                  <X className="h-3.5 w-3.5" />
                </GlassCircleButton>
              </div>
            </div>

      {/* Checker Tab */}
      {tab === 'checker' && (
        <div className="glass-scroll flex-1 space-y-2.5 overflow-y-auto pr-1">
          {diagnostics.length === 0 ? (
            <div className="rounded-2xl border border-teal-500/35 bg-teal-500/15 p-4 text-center">
              <CheckCircle2 className="mx-auto h-7 w-7 text-teal-600 dark:text-teal-300" />
              <p className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
                {parts.length === 0
                  ? 'Add parts to get started'
                  : 'Everything looks healthy!'}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                No short circuits, floating pins, or component overloads detected.
              </p>
            </div>
          ) : (
            diagnostics.map((diag) => {
              const isHighlighted = highlightedDiagnosticId === diag.id;
              const isError = diag.severity === 'error';
              return (
                <div
                  key={diag.id}
                  onMouseEnter={() => setHighlightedDiagnostic(diag.id)}
                  onMouseLeave={() => setHighlightedDiagnostic(null)}
                  onClick={() => {
                    setHighlightedDiagnostic(diag.id);
                    if (diag.partInstanceIds[0]) {
                      selectPart(diag.partInstanceIds[0]);
                    }
                  }}
                  className={`cursor-pointer rounded-2xl border p-3 transition ${
                    isError
                      ? 'border-rose-500/45 bg-rose-500/15 hover:bg-rose-500/20'
                      : 'border-amber-500/45 bg-amber-500/15 hover:bg-amber-500/20'
                  } ${isHighlighted ? 'ring-2 ring-orange-400' : ''}`}
                >
                  <div className="flex items-start gap-2">
                    {isError ? (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        {diag.title}
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                        {diag.message}
                      </p>
                      <div className="mt-2 rounded-xl bg-white/30 px-2.5 py-1.5 text-[11px] text-[var(--text-primary)] dark:bg-black/25">
                        <span className="font-semibold">How to fix: </span>
                        {diag.fixHint}
                      </div>
                      {diag.id === 'global_messy_wiring' && (
                        <button
                          type="button"
                          data-testid="checker-fix-wiring-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            const plan = computeTidyLayout({
                              parts,
                              wires,
                              selectedPartIds: [],
                              selectedWireIds: [],
                              getDef: getPartDefinition,
                              gridSnap,
                            });
                            applyTidySnapshot(plan.nextParts, plan.nextWires);
                          }}
                          className="glass-accent-btn mt-2 rounded-full px-3 py-1 text-[11px] font-semibold"
                        >
                          Fix wiring
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Inspector Tab */}
      {tab === 'inspector' && (
        <div className="glass-scroll flex-1 space-y-4 overflow-y-auto pr-1">
          {selectedPart && selectedPartDef && (
            <div className="space-y-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {selectedPartDef.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-1">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        CATEGORY_META[selectedPartDef.category].badgeClass
                      }`}
                    >
                      {getPartSubcategory(selectedPartDef)}
                    </span>
                    <span
                      title={MODEL_QUALITY_META[getPartModelQuality(selectedPartDef)].summary}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        MODEL_QUALITY_META[getPartModelQuality(selectedPartDef)].badgeClass
                      }`}
                    >
                      {MODEL_QUALITY_META[getPartModelQuality(selectedPartDef)].label}
                    </span>
                  </div>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {selectedPartDef.description}
                </p>
              </div>

              {/* Live Part Telemetry when running */}
              {isRunning && selectedRuntime && (
                <div className="rounded-2xl border border-orange-400/35 bg-orange-500/10 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-orange-800 dark:text-orange-200">
                      Live Telemetry
                    </p>
                    {realWorldMode && (
                      <span className="rounded-full bg-amber-500/20 px-2 py-0.5 font-mono text-[9.5px] font-semibold text-amber-800 dark:text-amber-300">
                        Real World Noise + Drift
                      </span>
                    )}
                  </div>
                  <p
                    data-testid="inspector-live-reading"
                    className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)]"
                  >
                    {selectedPartDef.getLiveReading?.(
                      selectedRuntime,
                      (selectedRuntime.internalState?.effectiveSensorProps as Record<string, unknown> | undefined) ??
                        selectedPart.props
                    )?.label ?? `Power ${formatPower(selectedRuntime.powerWatts)}`}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                    Dissipation: {formatPower(selectedRuntime.powerWatts)}
                  </p>
                </div>
              )}

              {/* Generic Property Schema Editor */}
              {selectedPartDef.propertySchema.length > 0 && (
                <div className="space-y-3 rounded-2xl border border-white/25 bg-white/10 p-3">
                  {selectedPartDef.propertySchema.some((f) => SENSOR_PROPERTY_KEYS.has(f.key)) && (
                    <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-2">
                      <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                        Real world mode (noise &amp; drift)
                      </span>
                      <button
                        type="button"
                        data-testid="inspector-real-world-toggle"
                        onClick={() => setRealWorldMode(!realWorldMode)}
                        className={`glass-focus rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold transition ${
                          realWorldMode
                            ? 'glass-accent-btn'
                            : 'border border-white/25 bg-white/10 text-[var(--text-muted)]'
                        }`}
                      >
                        {realWorldMode ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  )}
                  {selectedPartDef.propertySchema.map((field) => {
                    const val = selectedPart.props[field.key] ?? selectedPartDef.defaultProps[field.key];
                    const showLiveSlider =
                      field.type === 'number' &&
                      typeof field.min === 'number' &&
                      typeof field.max === 'number' &&
                      field.key !== 'resistance' &&
                      field.key !== 'capacitanceNf' &&
                      field.key !== 'capacitanceUf';
                    return (
                      <label key={field.key} className="block space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[var(--text-primary)]">
                            {field.label}
                          </span>
                          {field.unit && (
                            <span className="font-mono text-[11px] text-[var(--text-muted)]">
                              {field.unit}
                            </span>
                          )}
                        </div>

                        {field.type === 'number' && (
                          <div className="space-y-1.5">
                            <input
                              type="number"
                              value={Number(val ?? 0)}
                              min={field.min}
                              max={field.max}
                              step={field.step ?? 1}
                              onChange={(e) =>
                                updatePartProps(selectedPart.instanceId, {
                                  [field.key]: Number(e.target.value),
                                })
                              }
                              className="glass-focus w-full rounded-xl border border-white/35 bg-white/20 px-3 py-1.5 font-mono text-xs text-[var(--text-primary)]"
                            />
                            {showLiveSlider && (
                              <input
                                type="range"
                                data-testid={`prop-slider-${field.key}`}
                                aria-label={field.label}
                                min={field.min}
                                max={field.max}
                                step={field.step ?? 1}
                                value={Number(val ?? 0)}
                                onChange={(e) =>
                                  updatePartProps(
                                    selectedPart.instanceId,
                                    { [field.key]: Number(e.target.value) },
                                    false
                                  )
                                }
                                className="w-full accent-orange-500"
                              />
                            )}
                            {field.key === 'resistance' && selectedPartDef.id === 'resistor' && (
                              <ResistorValuePicker
                                resistance={Number(val ?? 330)}
                                tolerancePct={Number(selectedPart.props.tolerancePct ?? 5)}
                                bandCount={Number(selectedPart.props.bandCount ?? 4) === 5 ? 5 : 4}
                                onChange={(patch) => updatePartProps(selectedPart.instanceId, patch)}
                              />
                            )}
                            {field.key === 'capacitanceNf' && selectedPartDef.id === 'ceramic-capacitor' && (
                              <CapacitorCodePicker
                                mode="ceramic"
                                capacitanceNf={Number(val ?? 100)}
                                onChange={(patch) => updatePartProps(selectedPart.instanceId, patch)}
                              />
                            )}
                            {field.key === 'capacitanceUf' && selectedPartDef.id === 'capacitor' && (
                              <CapacitorCodePicker
                                mode="electrolytic"
                                capacitanceUf={Number(val ?? 100)}
                                onChange={(patch) => updatePartProps(selectedPart.instanceId, patch)}
                              />
                            )}
                          </div>
                        )}

                        {field.type === 'boolean' && (
                          <div className="flex items-center justify-between rounded-xl border border-white/25 bg-white/15 px-3 py-1.5">
                            <span className="font-mono text-xs text-[var(--text-secondary)]">
                              {val ? 'HIGH / ON' : 'LOW / OFF'}
                            </span>
                            <input
                              type="checkbox"
                              checked={Boolean(val)}
                              onChange={(e) =>
                                updatePartProps(selectedPart.instanceId, {
                                  [field.key]: e.target.checked,
                                })
                              }
                              className="h-4 w-4 accent-orange-500"
                            />
                          </div>
                        )}

                        {field.type === 'select' && (
                          <select
                            value={String(val ?? '')}
                            onChange={(e) => {
                              const raw = e.target.value;
                              const num = Number(raw);
                              const parsed =
                                field.options?.some((o) => typeof o.value === 'number') &&
                                !Number.isNaN(num)
                                  ? num
                                  : raw;
                              updatePartProps(selectedPart.instanceId, {
                                [field.key]: parsed,
                              });
                            }}
                            className="glass-focus w-full rounded-xl border border-white/35 bg-white/20 px-3 py-1.5 text-xs text-[var(--text-primary)]"
                          >
                            {field.options?.map((opt) => (
                              <option key={opt.value} value={opt.value} className="text-slate-900">
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        )}
                      </label>
                    );
                  })}
                </div>
              )}

              {/* Datasheet Pinout Diagram */}
              <PinoutDiagramView
                definition={selectedPartDef}
                instance={selectedPart}
                isDarkTheme={BACKDROP_THEMES[backdrop].isDark}
                isRunning={isRunning}
                runtime={selectedRuntime}
              />

              {/* Datasheet & Research Note Card */}
              {(selectedPartDef.datasheetUrl || researchNoteUrl || researchNoteText) && (
                <div className="space-y-2 rounded-2xl border border-white/25 bg-white/10 p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      <BookOpen className="h-3.5 w-3.5 text-orange-400" />
                      Datasheet & Research
                    </span>
                    {(selectedPartDef.datasheetUrl || researchNoteUrl) && (
                      <a
                        href={selectedPartDef.datasheetUrl ?? researchNoteUrl ?? '#'}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-sky-400/35 bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-sky-900 transition hover:bg-sky-500/25 dark:text-sky-200"
                      >
                        <span>Datasheet</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </div>
                  {researchNoteText && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowResearchNote((v) => !v)}
                        className="text-[11px] font-medium text-orange-700 underline decoration-dotted hover:opacity-80 dark:text-orange-300"
                      >
                        {showResearchNote ? 'Hide Research Note' : 'View Research Note'}
                      </button>
                      {showResearchNote && (
                        <pre className="glass-scroll mt-2 max-h-44 overflow-auto whitespace-pre-wrap rounded-xl border border-white/20 bg-slate-950/55 p-2.5 font-mono text-[10px] leading-relaxed text-slate-100">
                          {researchNoteText}
                        </pre>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Pins & Live Pin Voltages/Currents */}
              {isBreadboardPartId(selectedPartDef.id) ? (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Internal Bus Rails ({selectedPartDef.pins.length} tie points)
                  </p>
                  <div className="space-y-1 text-xs">
                    {[
                      { label: 'Top + Rail', id: 'tp1' },
                      { label: 'Top - Rail', id: 'tn1' },
                      { label: 'Bottom + Rail', id: 'bp1' },
                      { label: 'Bottom - Rail', id: 'bn1' },
                    ].map((rail) => (
                      <div
                        key={rail.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/20 bg-white/10 px-2.5 py-1.5"
                      >
                        <span className="font-medium text-[var(--text-primary)]">{rail.label}</span>
                        <span className="font-mono text-[10px] text-teal-800 dark:text-teal-200">
                          {isRunning ? formatVoltage(selectedRuntime?.pinVoltages[rail.id] ?? 0) : 'Horizontal Bus'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Pins ({selectedPartDef.pins.length})
                  </p>
                  <div className="space-y-1">
                    {selectedPartDef.pins.map((pin) => {
                      const v = selectedRuntime?.pinVoltages[pin.id] ?? 0;
                      const i = selectedRuntime?.pinCurrents[pin.id] ?? 0;
                      return (
                        <div
                          key={pin.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs"
                        >
                          <span className="truncate font-medium text-[var(--text-primary)]">
                            {pin.name}
                          </span>
                          {isRunning ? (
                            <span className="shrink-0 font-mono text-[10px] text-teal-800 dark:text-teal-200">
                              {formatVoltage(v)} • {formatCurrent(i)}
                            </span>
                          ) : (
                            <span className="shrink-0 font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                              {pin.electricalType}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <GlassPillButton onClick={rotateSelected} className="flex-1 justify-center">
                  <RotateCw className="h-3.5 w-3.5" />
                  Rotate ({selectedPart.rotation}°)
                </GlassPillButton>
                <GlassPillButton
                  onClick={deleteSelected}
                  className="justify-center text-rose-700 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </GlassPillButton>
              </div>
            </div>
          )}

          {selectedWire && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Wire Connection
                </h3>
                <p className="mt-1 font-mono text-xs text-[var(--text-secondary)]">
                  {formatEndpoint(selectedWire.from)} → {formatEndpoint(selectedWire.to)}
                </p>
              </div>

              {isRunning && selectedWireMetrics && (
                <div className="grid grid-cols-2 gap-2 rounded-2xl border border-teal-500/35 bg-teal-500/10 p-3 font-mono text-xs">
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)]">VOLTAGE</div>
                    <div className="font-semibold text-[var(--text-primary)]">
                      {formatVoltage(selectedWireMetrics.voltage)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)]">CURRENT</div>
                    <div className="font-semibold text-[var(--text-primary)]">
                      {formatCurrent(selectedWireMetrics.current)}
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className="block space-y-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Wire / Net Label
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. VCC, GND, SDA, D13..."
                    value={selectedWire.label ?? ''}
                    onChange={(e) => setWireLabel(selectedWire.id, e.target.value)}
                    className="glass-focus w-full rounded-xl border border-white/35 bg-white/20 px-3 py-1.5 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </label>
                <div className="flex flex-wrap gap-1">
                  {['VCC', 'GND', 'SDA', 'SCL', 'PWM', 'TX'].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setWireLabel(selectedWire.id, tag)}
                      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] transition ${
                        selectedWire.label === tag
                          ? 'glass-accent-btn font-semibold'
                          : 'border-white/25 bg-white/10 text-[var(--text-secondary)] hover:bg-white/20'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                  {selectedWire.label && (
                    <button
                      type="button"
                      onClick={() => setWireLabel(selectedWire.id, '')}
                      className="rounded-full border border-white/25 bg-white/10 px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)] hover:bg-white/20"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Wire Color
                </span>
                <div className="flex flex-wrap gap-2">
                  {WIRE_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      aria-label={c.label}
                      title={c.label}
                      onClick={() => setWireInstanceColor(selectedWire.id, c.hex)}
                      className={`h-7 w-7 rounded-full border-2 transition ${
                        selectedWire.color === c.hex
                          ? 'scale-110 border-white shadow-md'
                          : 'border-white/40 opacity-85 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              <GlassPillButton
                onClick={deleteSelected}
                className="w-full justify-center text-rose-700 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Wire
              </GlassPillButton>
            </div>
          )}

          {isMultiSelection && (
            <div className="space-y-3 rounded-2xl border border-orange-400/35 bg-orange-500/10 p-3.5">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Multiple Items Selected
                </h3>
                <p className="mt-1 font-mono text-xs text-[var(--text-secondary)]">
                  {selectedPartIds.length} part{selectedPartIds.length === 1 ? '' : 's'} •{' '}
                  {selectedWireIds.length} wire{selectedWireIds.length === 1 ? '' : 's'}
                </p>
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                Drag any selected part to move the group together. Press <kbd className="font-mono">Del</kbd> to remove, <kbd className="font-mono">Esc</kbd> to deselect, or <kbd className="font-mono">Ctrl+Z</kbd> to undo.
              </p>
              {selectedWireIds.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Recolor Selected Wires
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {WIRE_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        aria-label={`Recolor selected wires ${c.label}`}
                        onClick={() => setWiresColor(selectedWireIds, c.hex)}
                        className="h-6 w-6 rounded-full border border-white/60 transition hover:scale-110"
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              )}
              <div className="flex gap-2">
                <GlassPillButton
                  onClick={rotateSelected}
                  disabled={selectedPartIds.length === 0}
                  className="flex-1 justify-center"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  Rotate
                </GlassPillButton>
                <GlassPillButton
                  onClick={deleteSelected}
                  className="justify-center text-rose-700 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete All
                </GlassPillButton>
              </div>
            </div>
          )}

          {!selectedPart && !selectedWire && !isMultiSelection && (
            <div className="space-y-3">
              <DotMatrixTelemetry
                parts={parts}
                snapshot={snapshot}
                isRunning={isRunning}
                serialOutput={serialOutput}
              />

              <div className="rounded-2xl border border-white/25 bg-white/10 p-3.5">
                <p className="text-xs font-medium text-[var(--text-primary)]">Circuit Overview</p>
                <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-xs">
                  <div className="rounded-xl bg-white/15 p-2">
                    <div className="text-[10px] text-[var(--text-muted)]">PARTS</div>
                    <div className="text-base font-semibold">{parts.length}</div>
                  </div>
                  <div className="rounded-xl bg-white/15 p-2">
                    <div className="text-[10px] text-[var(--text-muted)]">WIRES</div>
                    <div className="text-base font-semibold">{wires.length}</div>
                  </div>
                </div>
              </div>

              {diagnostics.length > 0 && (
                <button
                  type="button"
                  onClick={() => setTab('checker')}
                  className={`w-full rounded-2xl border p-3 text-left text-xs transition ${
                    errorCount > 0
                      ? 'border-rose-500/45 bg-rose-500/15'
                      : 'border-amber-500/45 bg-amber-500/15'
                  }`}
                >
                  <div className="font-semibold text-[var(--text-primary)]">
                    {errorCount > 0
                      ? `${errorCount} issue${errorCount > 1 ? 's' : ''} found`
                      : `${warningCount} warning${warningCount > 1 ? 's' : ''}`}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    Click to inspect Smart Checker details →
                  </div>
                </button>
              )}

              <div className="rounded-2xl border border-dashed border-white/25 p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                Select a component or wire to inspect properties, or click interactive switches and buttons right on the canvas.
              </div>
            </div>
          )}
        </div>
      )}
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};
