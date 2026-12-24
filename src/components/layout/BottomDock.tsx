import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Cable,
  ChevronDown,
  Code2,
  Grid,
  MousePointer2,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  Trash2,
  Wand2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getPartDefinition } from '@/parts/registry';
import { useCircuitStore, WIRE_COLORS } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { useUiStore } from '@/state/useUiStore';
import { computeTidyLayout } from '@/utils/tidyLayout';
import { GlassCircleButton, GlassPillButton } from '@/components/glass/GlassPrimitives';
import { WireSettingsPanel } from '@/components/canvas/WireSettingsPanel';

export const BottomDock: React.FC = () => {
  const customWireTriggerRef = useRef<HTMLDivElement | null>(null);
  const [isWireDropdownOpen, setIsWireDropdownOpen] = useState(false);

  const parts = useCircuitStore((s) => s.parts);
  const wires = useCircuitStore((s) => s.wires);
  const activeTool = useCircuitStore((s) => s.activeTool);
  const wireColor = useCircuitStore((s) => s.wireColor);
  const gridSnap = useCircuitStore((s) => s.gridSnap);
  const viewport = useCircuitStore((s) => s.viewport);
  const selectedPartIds = useCircuitStore((s) => s.selectedPartIds);
  const selectedWireId = useCircuitStore((s) => s.selectedWireId);
  const selectedWireIds = useCircuitStore((s) => s.selectedWireIds);

  const isCodeDrawerOpen = useSimulationStore((s) => s.isCodeDrawerOpen);
  const isSerialOpen = useSimulationStore((s) => s.isSerialOpen);
  const isMentorOpen = useSimulationStore((s) => s.isMentorOpen);
  const isScopeOpen = useUiStore((s) => s.isScopeOpen);
  const isWireMenuOpen = useUiStore((s) => s.isWireMenuOpen);
  const tidyPreview = useUiStore((s) => s.tidyPreview);
  const toggleScope = useUiStore((s) => s.toggleScope);
  const setWireMenuOpen = useUiStore((s) => s.setWireMenuOpen);
  const setTidyPreview = useUiStore((s) => s.setTidyPreview);
  const setCodeDrawerOpen = useSimulationStore((s) => s.setCodeDrawerOpen);
  const setSerialOpen = useSimulationStore((s) => s.setSerialOpen);
  const setMentorOpen = useSimulationStore((s) => s.setMentorOpen);

  const setActiveTool = useCircuitStore((s) => s.setActiveTool);
  const setWireColor = useCircuitStore((s) => s.setWireColor);
  const updateWireSettings = useCircuitStore((s) => s.updateWireSettings);
  const toggleGridSnap = useCircuitStore((s) => s.toggleGridSnap);
  const setViewport = useCircuitStore((s) => s.setViewport);
  const resetViewport = useCircuitStore((s) => s.resetViewport);
  const rotateSelected = useCircuitStore((s) => s.rotateSelected);
  const deleteSelected = useCircuitStore((s) => s.deleteSelected);

  const hasSelection =
    selectedPartIds.length > 0 || selectedWireIds.length > 0 || Boolean(selectedWireId);

  useEffect(() => {
    if (activeTool !== 'wire') {
      setIsWireDropdownOpen(false);
    }
  }, [activeTool]);

  useEffect(() => {
    if (!isWireDropdownOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (customWireTriggerRef.current?.contains(e.target as Node)) return;
      setIsWireDropdownOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsWireDropdownOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isWireDropdownOpen]);

  const handleOpenTidyPreview = () => {
    setWireMenuOpen(false);
    setIsWireDropdownOpen(false);
    if (parts.length === 0) return;
    const plan = computeTidyLayout({
      parts,
      wires,
      selectedPartIds,
      selectedWireIds,
      getDef: getPartDefinition,
      gridSnap,
    });
    setTidyPreview(plan);
  };

  return (
    <nav aria-label="Canvas quick tools" className="relative z-30 flex justify-center">
      <div className="glass-pill relative flex max-w-full flex-wrap items-center justify-center gap-1 px-2.5 py-1.5">
        {/* Select Mode & Wire Section */}
        <GlassPillButton
          active={activeTool === 'select'}
          onClick={() => setActiveTool('select')}
          title="Select & Move tool (V)"
        >
          <MousePointer2 className="h-3.5 w-3.5" />
          <span>Select</span>
        </GlassPillButton>

        <div ref={customWireTriggerRef} className="relative flex items-center gap-1">
          <GlassPillButton
            active={activeTool === 'wire'}
            aria-expanded={isWireDropdownOpen}
            aria-haspopup="menu"
            onClick={() => {
              if (activeTool !== 'wire') {
                setActiveTool('wire');
                setWireMenuOpen(false);
                setIsWireDropdownOpen(true);
              } else {
                setIsWireDropdownOpen((prev) => {
                  const next = !prev;
                  if (next) setWireMenuOpen(false);
                  return next;
                });
              }
            }}
            title="Wire tool (W)"
          >
            <Cable className="h-3.5 w-3.5" />
            <span>Wire</span>
            <ChevronDown
              className={`h-3 w-3 opacity-85 transition-transform ${
                isWireDropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </GlassPillButton>

          {/* Compact dropdown inside the Wire toolbar button housing Custom Wire Settings */}
          {isWireDropdownOpen && (
            <div
              role="menu"
              aria-label="Wire options"
              className="glass-popover absolute bottom-full left-0 z-40 mb-2 flex items-center gap-1.5 rounded-2xl p-1.5"
            >
              <GlassPillButton
                active={isWireMenuOpen}
                onClick={() => {
                  setIsWireDropdownOpen(false);
                  setWireMenuOpen(true);
                }}
                title="Customize wire routing style, color, thickness, and animations"
                aria-label="Custom wire settings"
                className="whitespace-nowrap"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Custom</span>
              </GlassPillButton>
            </div>
          )}

          {/* Wire Color Quick Palette */}
          <div className="hidden items-center gap-1 px-1 2xl:flex">
            {WIRE_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                title={`Wire color: ${c.label}`}
                aria-label={`Wire color ${c.label}`}
                onClick={() => {
                  setWireColor(c.hex);
                  updateWireSettings({ colorByMeaning: false });
                }}
                className={`h-3.5 w-3.5 rounded-full border transition ${
                  wireColor.toLowerCase() === c.hex.toLowerCase()
                    ? 'scale-125 border-white shadow-sm'
                    : 'border-white/40 opacity-80 hover:opacity-100'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>

        <span className="h-5 w-px bg-white/25" aria-hidden="true" />

        {/* Part Actions + Tidy */}
        <GlassCircleButton
          label="Rotate selected (R)"
          onClick={rotateSelected}
          disabled={selectedPartIds.length === 0}
        >
          <RotateCw className="h-4 w-4" />
        </GlassCircleButton>

        <GlassCircleButton
          label="Delete selected (Del)"
          onClick={deleteSelected}
          disabled={!hasSelection}
        >
          <Trash2 className="h-4 w-4" />
        </GlassCircleButton>

        <GlassCircleButton
          label={gridSnap ? 'Grid snap: On' : 'Grid snap: Off'}
          active={gridSnap}
          onClick={toggleGridSnap}
        >
          <Grid className="h-4 w-4" />
        </GlassCircleButton>

        <GlassPillButton
          active={Boolean(tidyPreview)}
          onClick={handleOpenTidyPreview}
          disabled={parts.length === 0}
          title={
            hasSelection
              ? 'Tidy selected parts and wires (with preview)'
              : 'Tidy all parts and wires on the grid (with preview)'
          }
        >
          <Wand2 className="h-3.5 w-3.5" />
          <span>Tidy</span>
        </GlassPillButton>

        <span className="h-5 w-px bg-white/25" aria-hidden="true" />

        {/* Zoom controls */}
        <GlassCircleButton
          label="Zoom out"
          onClick={() =>
            setViewport((v) => ({ ...v, zoom: Math.max(0.35, v.zoom * 0.85) }))
          }
        >
          <ZoomOut className="h-4 w-4" />
        </GlassCircleButton>

        <button
          type="button"
          onClick={resetViewport}
          title="Reset zoom and pan"
          className="glass-focus flex items-center gap-1 rounded-full px-2 py-1 font-mono text-xs font-medium text-[var(--text-primary)] hover:bg-white/20"
        >
          <span>{Math.round(viewport.zoom * 100)}%</span>
          <RotateCcw className="h-3 w-3 opacity-70" />
        </button>

        <GlassCircleButton
          label="Zoom in"
          onClick={() =>
            setViewport((v) => ({ ...v, zoom: Math.min(2.6, v.zoom * 1.15) }))
          }
        >
          <ZoomIn className="h-4 w-4" />
        </GlassCircleButton>

        <span className="h-5 w-px bg-white/25" aria-hidden="true" />

        <GlassPillButton
          active={isScopeOpen}
          onClick={toggleScope}
          title="Open Hardware Waveform Scope"
        >
          <Activity className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Scope</span>
        </GlassPillButton>

        <GlassPillButton
          active={isCodeDrawerOpen}
          onClick={() => setCodeDrawerOpen(!isCodeDrawerOpen)}
          title="Open Arduino Code Editor"
        >
          <Code2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Code</span>
        </GlassPillButton>

        <GlassPillButton
          active={isSerialOpen}
          onClick={() => setSerialOpen(!isSerialOpen)}
          title="Open Serial Monitor"
        >
          <Terminal className="h-3.5 w-3.5" />
          <span className="hidden 2xl:inline">Serial Monitor</span>
          <span className="hidden sm:inline 2xl:hidden">Serial</span>
        </GlassPillButton>

        <GlassPillButton
          active={isMentorOpen}
          onClick={() => setMentorOpen(!isMentorOpen)}
          title="Open Sparky AI Mentor"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span className="hidden 2xl:inline">Sparky Mentor</span>
          <span className="hidden sm:inline 2xl:hidden">Sparky</span>
        </GlassPillButton>
      </div>

      {/* Responsive Wire Settings Popup */}
      <WireSettingsPanel
        open={isWireMenuOpen}
        onClose={() => setWireMenuOpen(false)}
        anchorContainerRef={customWireTriggerRef}
      />
    </nav>
  );
};
