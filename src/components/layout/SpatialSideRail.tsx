import React from 'react';
import {
  Activity,
  Cable,
  ClipboardList,
  Code2,
  Cpu,
  LayoutGrid,
  MousePointer2,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { useUiStore } from '@/state/useUiStore';
import { GlassCircleButton } from '@/components/glass/GlassPrimitives';
import { RadialDialMenu } from '@/components/glass/RadialDialMenu';

/**
 * Spatial glass slim vertical icon dock holding Parts Shelf, Plus Quick Dial,
 * Scope, Code Editor, Serial Monitor, Report, Gallery & Sparky AI Mentor.
 */
export const SpatialSideRail: React.FC = () => {
  const activeTool = useCircuitStore((s) => s.activeTool);
  const setActiveTool = useCircuitStore((s) => s.setActiveTool);

  const isShelfOpen = useUiStore((s) => s.isShelfOpen);
  const toggleShelf = useUiStore((s) => s.toggleShelf);
  const isScopeOpen = useUiStore((s) => s.isScopeOpen);
  const toggleScope = useUiStore((s) => s.toggleScope);
  const setReportOpen = useUiStore((s) => s.setReportOpen);
  const setGalleryOpen = useUiStore((s) => s.setGalleryOpen);

  const isCodeDrawerOpen = useSimulationStore((s) => s.isCodeDrawerOpen);
  const isSerialOpen = useSimulationStore((s) => s.isSerialOpen);
  const isMentorOpen = useSimulationStore((s) => s.isMentorOpen);
  const setCodeDrawerOpen = useSimulationStore((s) => s.setCodeDrawerOpen);
  const setSerialOpen = useSimulationStore((s) => s.setSerialOpen);
  const setMentorOpen = useSimulationStore((s) => s.setMentorOpen);

  return (
    <aside
      aria-label="Spatial Quick Dock"
      className="glass-pill relative z-40 flex shrink-0 flex-col items-center justify-between gap-2 px-1.5 py-2.5"
    >
      <div className="flex flex-col items-center gap-1.5">
        <GlassCircleButton
          label={isShelfOpen ? 'Hide Parts Shelf (B)' : 'Show Parts Shelf (B)'}
          active={isShelfOpen}
          onClick={toggleShelf}
        >
          <Cpu className="h-4 w-4" />
        </GlassCircleButton>

        <GlassCircleButton
          label="Select & Move (V)"
          active={activeTool === 'select'}
          onClick={() => setActiveTool('select')}
        >
          <MousePointer2 className="h-4 w-4" />
        </GlassCircleButton>

        <GlassCircleButton
          label="Wire Mode (W)"
          active={activeTool === 'wire'}
          onClick={() => setActiveTool('wire')}
        >
          <Cable className="h-4 w-4" />
        </GlassCircleButton>

        <RadialDialMenu />

        <span className="my-0.5 h-px w-5 bg-white/25" aria-hidden="true" />

        <GlassCircleButton
          label="Waveform Oscilloscope (O)"
          active={isScopeOpen}
          onClick={toggleScope}
        >
          <Activity className="h-4 w-4" />
        </GlassCircleButton>

        <GlassCircleButton
          label="Sketch Code Editor (C)"
          active={isCodeDrawerOpen}
          onClick={() => setCodeDrawerOpen(!isCodeDrawerOpen)}
        >
          <Code2 className="h-4 w-4" />
        </GlassCircleButton>

        <GlassCircleButton
          label="Serial Monitor (M)"
          active={isSerialOpen}
          onClick={() => setSerialOpen(!isSerialOpen)}
        >
          <Terminal className="h-4 w-4" />
        </GlassCircleButton>

        <GlassCircleButton
          label="Result Report & BOM"
          onClick={() => setReportOpen(true)}
        >
          <ClipboardList className="h-4 w-4" />
        </GlassCircleButton>

        <GlassCircleButton
          label="Public Starter Gallery"
          onClick={() => setGalleryOpen(true)}
        >
          <LayoutGrid className="h-4 w-4" />
        </GlassCircleButton>
      </div>

      <GlassCircleButton
        label="Sparky AI Mentor (K)"
        active={isMentorOpen}
        onClick={() => setMentorOpen(!isMentorOpen)}
      >
        <Sparkles className="h-4 w-4" />
      </GlassCircleButton>
    </aside>
  );
};
