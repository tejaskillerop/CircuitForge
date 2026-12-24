import React, { useEffect, useRef } from 'react';
import { Cable, Check, Pipette, RotateCcw, X } from 'lucide-react';
import { DEFAULT_WIRE_SETTINGS, WireSettings, WireStyle } from '@/parts/types';
import { useCircuitStore, WIRE_COLORS } from '@/state/useCircuitStore';
import { GlassCircleButton } from '@/components/glass/GlassPrimitives';

const WIRE_STYLE_OPTIONS: Array<{ id: WireStyle; label: string; hint: string }> = [
  { id: 'curved', label: 'Curved', hint: 'Smooth arcs' },
  { id: 'right-angle', label: 'Right angle', hint: 'Smart + hops' },
  { id: 'straight', label: 'Straight', hint: 'Direct shortest' },
  { id: 'octilinear', label: '45° Corners', hint: 'Chamfered' },
];

const THICKNESS_PRESETS = [
  { label: 'Thin', value: 2.5 },
  { label: 'Std', value: 3.6 },
  { label: 'Thick', value: 5.0 },
];

interface WireSettingsPanelProps {
  open: boolean;
  onClose: () => void;
  anchorContainerRef?: React.RefObject<HTMLElement | null>;
}

export const WireSettingsPanel: React.FC<WireSettingsPanelProps> = ({
  open,
  onClose,
  anchorContainerRef,
}) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const baselineRef = useRef<{ wireColor: string; wireSettings: WireSettings } | null>(null);

  const wireColor = useCircuitStore((s) => s.wireColor);
  const wireSettings = useCircuitStore((s) => s.wireSettings);
  const setWireColor = useCircuitStore((s) => s.setWireColor);
  const updateWireSettings = useCircuitStore((s) => s.updateWireSettings);
  const resetWireSettings = useCircuitStore((s) => s.resetWireSettings);

  useEffect(() => {
    if (open) {
      const s = useCircuitStore.getState();
      baselineRef.current = {
        wireColor: s.wireColor,
        wireSettings: { ...s.wireSettings },
      };
    } else {
      baselineRef.current = null;
    }
  }, [open]);

  const handleCancel = () => {
    if (baselineRef.current) {
      setWireColor(baselineRef.current.wireColor);
      updateWireSettings(baselineRef.current.wireSettings);
    }
    onClose();
  };

  const handleApply = () => {
    baselineRef.current = null;
    onClose();
  };

  const handleResetToDefault = () => {
    resetWireSettings();
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (anchorContainerRef?.current?.contains(target)) return;
      handleCancel();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleCancel();
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  if (!open) return null;

  const isPresetColor = WIRE_COLORS.some(
    (c) => c.hex.toLowerCase() === wireColor.toLowerCase()
  );
  const isAtDefaults =
    wireSettings.style === DEFAULT_WIRE_SETTINGS.style &&
    Math.abs(wireSettings.thickness - DEFAULT_WIRE_SETTINGS.thickness) < 0.05 &&
    wireSettings.showCurrentDots === DEFAULT_WIRE_SETTINGS.showCurrentDots &&
    wireSettings.colorByMeaning === DEFAULT_WIRE_SETTINGS.colorByMeaning &&
    wireSettings.highlightNetOnClick === DEFAULT_WIRE_SETTINGS.highlightNetOnClick &&
    wireColor.toLowerCase() === WIRE_COLORS[0].hex.toLowerCase();

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Wire Settings"
      className="glass-popover fixed bottom-[78px] left-4 z-50 flex max-h-[calc(100vh-216px)] w-[404px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden sm:left-[76px]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--glass-border)] px-4 py-1.5">
        <div className="flex items-center gap-2">
          <span
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white shadow-sm"
            style={{ background: 'var(--accent-gradient)' }}
          >
            <Cable className="h-3.5 w-3.5" />
          </span>
          <div>
            <h3 className="text-[13px] font-semibold leading-tight text-[var(--text-primary)]">
              Wire Settings
            </h3>
            <p className="text-[10px] text-[var(--text-muted)]">
              Saved with active project
            </p>
          </div>
        </div>

        <GlassCircleButton label="Close Wire Settings" onClick={handleCancel}>
          <X className="h-3.5 w-3.5" />
        </GlassCircleButton>
      </div>

      {/* Scrollable Body (fits cleanly between top bar and dock at standard heights) */}
      <div className="glass-scroll flex-1 space-y-2 overflow-y-auto px-4 py-2">
        {/* 1. Routing Style */}
        <section className="space-y-1">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Routing Style
          </span>
          <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Wire style">
            {WIRE_STYLE_OPTIONS.map((opt) => {
              const selected = wireSettings.style === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  title={opt.hint}
                  onClick={() => updateWireSettings({ style: opt.id })}
                  className={`glass-focus rounded-xl border px-2 py-1 text-left transition ${
                    selected
                      ? 'glass-accent-btn font-semibold'
                      : 'border-[var(--glass-border)] bg-[var(--pill-bg)] text-[var(--text-primary)] hover:bg-[var(--pill-hover)]'
                  }`}
                >
                  <div className="text-[11.5px] leading-tight">{opt.label}</div>
                  <div
                    className={`text-[9.5px] leading-tight ${
                      selected ? 'text-white/85' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {opt.hint}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Wire Color & Thickness side-by-side on sm+ */}
        <div className="grid grid-cols-1 gap-2.5 border-t border-[var(--glass-border)] pt-2 sm:grid-cols-2">
          {/* Wire Color */}
          <section className="space-y-1.5">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Color
              </span>
              <span className="rounded-full border border-[var(--glass-border)] bg-[var(--pill-bg)] px-1.5 py-0.2 font-mono text-[9.5px] uppercase text-[var(--text-secondary)]">
                {wireSettings.colorByMeaning ? 'Semantic' : wireColor}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {WIRE_COLORS.map((c) => {
                const active =
                  !wireSettings.colorByMeaning &&
                  wireColor.toLowerCase() === c.hex.toLowerCase();
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={`Preset color ${c.label}`}
                    title={c.label}
                    onClick={() => {
                      setWireColor(c.hex);
                      if (wireSettings.colorByMeaning) {
                        updateWireSettings({ colorByMeaning: false });
                      }
                    }}
                    className={`glass-focus h-5 w-5 rounded-full border-2 transition ${
                      active
                        ? 'scale-110 border-white ring-2 ring-orange-400/75'
                        : 'border-white/40 opacity-90 hover:scale-105 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}

              <label
                title="Pick custom wire color"
                className={`glass-focus relative flex h-5 cursor-pointer items-center gap-1 rounded-full border px-2 text-[10px] font-medium transition ${
                  !wireSettings.colorByMeaning && !isPresetColor
                    ? 'border-white ring-2 ring-orange-400/75'
                    : 'border-[var(--glass-border)] bg-[var(--pill-bg)] text-[var(--text-primary)] hover:bg-[var(--pill-hover)]'
                }`}
                style={
                  !wireSettings.colorByMeaning && !isPresetColor
                    ? { backgroundColor: wireColor, color: '#ffffff' }
                    : undefined
                }
              >
                <Pipette className="h-2.5 w-2.5" />
                <span>Pick</span>
                <input
                  type="color"
                  aria-label="Custom wire color picker"
                  value={wireColor}
                  onChange={(e) => {
                    setWireColor(e.target.value);
                    if (wireSettings.colorByMeaning) {
                      updateWireSettings({ colorByMeaning: false });
                    }
                  }}
                  className="sr-only"
                />
              </label>
            </div>
          </section>

          {/* Thickness */}
          <section className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Thickness
              </span>
              <span className="font-mono text-[10.5px] font-semibold text-[var(--text-primary)]">
                {wireSettings.thickness.toFixed(1)} px
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {THICKNESS_PRESETS.map((t) => {
                const active = Math.abs(wireSettings.thickness - t.value) < 0.2;
                return (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => updateWireSettings({ thickness: t.value })}
                    className={`glass-focus rounded-lg border px-1.5 py-0.5 font-mono text-[10.5px] transition ${
                      active
                        ? 'glass-accent-btn font-semibold'
                        : 'border-[var(--glass-border)] bg-[var(--pill-bg)] text-[var(--text-secondary)] hover:bg-[var(--pill-hover)]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <input
              type="range"
              aria-label="Wire thickness slider"
              min={1.5}
              max={6.5}
              step={0.1}
              value={wireSettings.thickness}
              onChange={(e) => updateWireSettings({ thickness: Number(e.target.value) })}
              className="w-full accent-orange-500"
            />
          </section>
        </div>

        {/* 3. Color by Meaning & Animation / Flow Indicators */}
        <section className="space-y-1 border-t border-[var(--glass-border)] pt-2">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Behavior &amp; Visuals
          </span>

          <label
            title="Power red, GND dark charcoal, Signal blue/violet"
            className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--pill-bg)] px-2.5 py-1 transition hover:bg-[var(--pill-hover)]"
          >
            <div className="flex items-center gap-2">
              <span className="text-[11.5px] font-medium text-[var(--text-primary)]">
                Color by meaning
              </span>
              <span className="hidden text-[9.5px] text-[var(--text-muted)] sm:inline">
                (VCC red · GND dark · Sig blue)
              </span>
            </div>
            <input
              type="checkbox"
              aria-label="Color by meaning"
              checked={wireSettings.colorByMeaning}
              onChange={(e) => updateWireSettings({ colorByMeaning: e.target.checked })}
              className="h-3.5 w-3.5 shrink-0 accent-orange-500"
            />
          </label>

          <label
            title="Animate current-flow direction pulses while running"
            className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--pill-bg)] px-2.5 py-1 transition hover:bg-[var(--pill-hover)]"
          >
            <div className="flex items-center gap-2">
              <span className="text-[11.5px] font-medium text-[var(--text-primary)]">
                Moving current dots
              </span>
              <span className="hidden text-[9.5px] text-[var(--text-muted)] sm:inline">
                (Animated live current flow)
              </span>
            </div>
            <input
              type="checkbox"
              aria-label="Moving current dots"
              checked={wireSettings.showCurrentDots}
              onChange={(e) => updateWireSettings({ showCurrentDots: e.target.checked })}
              className="h-3.5 w-3.5 shrink-0 accent-orange-500"
            />
          </label>

          <label
            title="Illuminate connected net traces & dim unrelated wires when clicked"
            className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--glass-border)] bg-[var(--pill-bg)] px-2.5 py-1 transition hover:bg-[var(--pill-hover)]"
          >
            <div className="flex items-center gap-2">
              <span className="text-[11.5px] font-medium text-[var(--text-primary)]">
                Highlight net on wire click
              </span>
              <span className="hidden text-[9.5px] text-[var(--text-muted)] sm:inline">
                (Dim unrelated wires)
              </span>
            </div>
            <input
              type="checkbox"
              aria-label="Highlight net on wire click"
              checked={wireSettings.highlightNetOnClick}
              onChange={(e) => updateWireSettings({ highlightNetOnClick: e.target.checked })}
              className="h-3.5 w-3.5 shrink-0 accent-orange-500"
            />
          </label>
        </section>
      </div>

      {/* Pinned Footer Controls (always visible, never clipped) */}
      <div className="flex items-center justify-between gap-2 border-t border-[var(--glass-border)] px-4 py-2">
        <button
          type="button"
          onClick={handleResetToDefault}
          disabled={isAtDefaults}
          className="glass-btn glass-focus flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium disabled:opacity-45"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset to Default</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCancel}
            className="glass-btn glass-focus rounded-full px-3 py-1.5 text-xs font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="glass-accent-btn glass-focus flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Apply</span>
          </button>
        </div>
      </div>
    </div>
  );
};
