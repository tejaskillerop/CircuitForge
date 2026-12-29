import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Check,
  ClipboardList,
  Download,
  FolderOpen,
  Home,
  LayoutGrid,
  Palette,
  Redo2,
  Settings2,
  Share2,
  Sparkles,
  Undo2,
  Upload,
} from 'lucide-react';
import { BACKDROP_LIST } from '@/app/themes';
import { MAJOR_EXAMPLES, MINOR_EXAMPLES, StarterExample } from '@/examples';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { useBadgeStore } from '@/state/useBadgeStore';
import { useUiStore } from '@/state/useUiStore';
import { downloadProjectJson, parseProjectJson } from '@/state/storage';
import { buildShareUrl } from '@/state/shareUrl';
import { GlassCircleButton, GlassPillButton } from '@/components/glass/GlassPrimitives';
import { TactileRunControl } from '@/components/glass/TactileRunControl';

interface TopNavPillProps {
  onOpenReport?: () => void;
  onOpenGallery?: () => void;
}

export const TopNavPill: React.FC<TopNavPillProps> = ({ onOpenReport, onOpenGallery }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const themeMenuRef = useRef<HTMLDivElement | null>(null);
  const examplesMenuRef = useRef<HTMLDivElement | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [showThemes, setShowThemes] = useState(false);
  const [showExamples, setShowExamples] = useState(false);
  const [exampleTier, setExampleTier] = useState<'minor' | 'major'>('minor');
  const [copiedShare, setCopiedShare] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    if (!showThemes && !showExamples) return;
    const onPointerDown = (e: PointerEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setShowThemes(false);
      }
      if (examplesMenuRef.current && !examplesMenuRef.current.contains(e.target as Node)) {
        setShowExamples(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowThemes(false);
        setShowExamples(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [showThemes, showExamples]);

  const projectName = useCircuitStore((s) => s.projectName);
  const backdrop = useCircuitStore((s) => s.backdrop);
  const isRunning = useCircuitStore((s) => s.isRunning);
  const canUndo = useCircuitStore((s) => s.past.length > 0);
  const canRedo = useCircuitStore((s) => s.future.length > 0);

  const setProjectName = useCircuitStore((s) => s.setProjectName);
  const setBackdrop = useCircuitStore((s) => s.setBackdrop);
  const setSettingsOpen = useUiStore((s) => s.setSettingsOpen);
  const openLandingPage = useUiStore((s) => s.openLandingPage);
  const viewMode = useUiStore((s) => s.viewMode);
  const setViewMode = useUiStore((s) => s.setViewMode);
  const toggleRunning = useCircuitStore((s) => s.toggleRunning);
  const undo = useCircuitStore((s) => s.undo);
  const redo = useCircuitStore((s) => s.redo);
  const loadProject = useCircuitStore((s) => s.loadProject);
  const resetViewport = useCircuitStore((s) => s.resetViewport);
  const toSerializedProject = useCircuitStore((s) => s.toSerializedProject);
  const setSerialOpen = useSimulationStore((s) => s.setSerialOpen);
  const compileAndUpload = useSimulationStore((s) => s.compileAndUpload);
  const setProfileOpen = useBadgeStore((s) => s.setProfileOpen);
  const earnedCount = useBadgeStore((s) => s.earnedCount);
  const level = useBadgeStore((s) => s.level);

  const handleLoadExample = (example: StarterExample) => {
    loadProject(example.project, false);
    resetViewport();
    setShowExamples(false);
    setSerialOpen(Boolean(example.openSerialOnLoad));
    // Compile & start ready-to-run simulation on next microtask after store update
    setTimeout(() => {
      compileAndUpload(true);
    }, 0);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseProjectJson(text);
      loadProject(parsed);
      setImportError(null);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Could not import project JSON.');
    } finally {
      e.target.value = '';
    }
  };

  const handleCopyShareLink = async () => {
    const shareUrl = buildShareUrl(toSerializedProject());
    try {
      window.history.replaceState(null, '', `#${shareUrl.split('#')[1]}`);
    } catch {
      // Ignore read-only history restrictions in tests
    }
    await navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  };

  return (
    <header className="relative z-30 flex flex-wrap items-center justify-between gap-3">
      <div className="glass-pill flex w-full flex-wrap items-center justify-between gap-2 px-4 py-2">
        {/* Brand + Home + Project Name */}
        <div className="flex items-center gap-2.5">
          <GlassCircleButton
            label="Return to Welcome Page"
            data-testid="home-landing-btn"
            onClick={openLandingPage}
            className="h-8 w-8"
          >
            <Home className="h-3.5 w-3.5" />
          </GlassCircleButton>

          <button
            type="button"
            onClick={onOpenGallery}
            title="Open CircuitForge Public Gallery"
            className="glass-focus flex items-center gap-2 rounded-full pr-1 text-left transition hover:opacity-90"
          >
            <span
              className="flex h-8 w-8 items-center justify-center rounded-full text-white shadow-md"
              style={{ background: 'var(--accent-gradient)', boxShadow: 'var(--accent-glow)' }}
            >
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              CircuitForge
            </span>
          </button>

          <span className="h-5 w-px bg-white/30" aria-hidden="true" />

          {editingName ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setEditingName(false);
              }}
              className="flex items-center gap-1"
            >
              <input
                type="text"
                value={projectName}
                autoFocus
                aria-label="Project name"
                onChange={(e) => setProjectName(e.target.value)}
                onBlur={() => setEditingName(false)}
                className="glass-focus rounded-full border border-white/40 bg-white/25 px-3 py-1 text-xs font-medium text-[var(--text-primary)]"
              />
              <GlassCircleButton label="Save name" type="submit" className="h-7 w-7">
                <Check className="h-3.5 w-3.5" />
              </GlassCircleButton>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setEditingName(true)}
              className="glass-focus rounded-full px-3 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/20 hover:text-[var(--text-primary)]"
              title="Click to rename project"
            >
              {projectName}
            </button>
          )}
        </div>

        {/* Center Hardware-Recorder Tactile Run/Stop & 2D/3D View Switch */}
        <div className="flex items-center gap-2.5">
          <div
            role="group"
            aria-label="Workspace View Mode"
            data-testid="view-mode-switch"
            className="flex rounded-full border border-white/30 bg-white/15 p-0.5 shadow-inner"
          >
            <button
              type="button"
              data-testid="view-mode-2d-btn"
              aria-pressed={viewMode === '2d'}
              onClick={() => setViewMode('2d')}
              className={`glass-focus rounded-full px-3 py-1 text-xs font-semibold transition ${
                viewMode === '2d'
                  ? 'glass-accent-btn'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              2D
            </button>
            <button
              type="button"
              data-testid="view-mode-3d-btn"
              aria-pressed={viewMode === '3d'}
              onClick={() => setViewMode('3d')}
              className={`glass-focus rounded-full px-3 py-1 text-xs font-semibold transition ${
                viewMode === '3d'
                  ? 'glass-accent-btn'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              3D
            </button>
          </div>

          <TactileRunControl
            checked={isRunning}
            onChange={(next) => toggleRunning(next)}
            label={isRunning ? 'Stop simulation' : 'Run simulation'}
          />
          <span className="hidden text-xs font-medium text-[var(--text-secondary)] sm:inline">
            {isRunning ? 'Live' : 'Standby'}
          </span>
        </div>

        {/* Right Controls: Undo/Redo, Save/Import, Backdrop Switcher */}
        <div className="flex items-center gap-2">
          <GlassCircleButton label="Undo (Ctrl+Z)" onClick={undo} disabled={!canUndo}>
            <Undo2 className="h-4 w-4" />
          </GlassCircleButton>
          <GlassCircleButton label="Redo (Ctrl+Shift+Z)" onClick={redo} disabled={!canRedo}>
            <Redo2 className="h-4 w-4" />
          </GlassCircleButton>

          <span className="mx-0.5 h-5 w-px bg-white/25" aria-hidden="true" />

          <GlassPillButton
            onClick={() => downloadProjectJson(toSerializedProject())}
            title="Export circuit JSON"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Save</span>
          </GlassPillButton>

          <GlassPillButton
            onClick={() => fileInputRef.current?.click()}
            title="Import circuit JSON"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Open</span>
          </GlassPillButton>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleImportFile}
          />

          <GlassPillButton
            onClick={handleCopyShareLink}
            title="Copy shareable project URL"
          >
            {copiedShare ? (
              <Check className="h-3.5 w-3.5 text-teal-400" />
            ) : (
              <Share2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden xl:inline">{copiedShare ? 'Link Copied' : 'Share'}</span>
          </GlassPillButton>

          <GlassPillButton
            onClick={onOpenReport}
            title="Open post-run Result Report & Parts List"
          >
            <ClipboardList className="h-3.5 w-3.5 text-teal-500" />
            <span className="hidden xl:inline">Report</span>
          </GlassPillButton>

          <GlassPillButton
            onClick={onOpenGallery}
            title="Open Starter Hub & Public Gallery"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Gallery</span>
          </GlassPillButton>

          <div ref={examplesMenuRef} className="relative">
            <GlassPillButton
              active={showExamples}
              onClick={() => setShowExamples((v) => !v)}
              title="Open Minor & Major example circuits"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Examples</span>
            </GlassPillButton>

            {showExamples && (
              <div className="glass-popover glass-scroll absolute right-0 top-12 z-40 max-h-[75vh] w-96 overflow-y-auto p-3">
                <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Circuit Examples
                  </p>
                  <div className="flex rounded-full border border-white/30 bg-black/5 p-0.5 dark:bg-white/10">
                    <button
                      type="button"
                      onClick={() => setExampleTier('minor')}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                        exampleTier === 'minor'
                          ? 'glass-accent-btn'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      Minor ({MINOR_EXAMPLES.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setExampleTier('major')}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                        exampleTier === 'major'
                          ? 'glass-accent-btn'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      Major ({MAJOR_EXAMPLES.length})
                    </button>
                  </div>
                </div>
                <div className="glass-scroll max-h-80 space-y-1.5 overflow-y-auto pr-1">
                  {(exampleTier === 'minor' ? MINOR_EXAMPLES : MAJOR_EXAMPLES).map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => handleLoadExample(ex)}
                      className="glass-focus flex w-full flex-col rounded-2xl px-3 py-2 text-left transition hover:bg-orange-500/15"
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          {ex.title}
                        </span>
                        <span className="rounded-full bg-white/40 px-2 py-0.2 text-[9.5px] font-medium text-[var(--text-secondary)] dark:bg-white/10">
                          {ex.categoryTag}
                        </span>
                      </div>
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        {ex.subtitle}
                      </span>
                      {ex.modelNote && (
                        <span className="mt-1 text-[10px] italic text-amber-700 dark:text-amber-300">
                          {ex.modelNote}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <GlassPillButton
            onClick={() => setProfileOpen(true)}
            title="Open Maker Profile & Badges"
          >
            <Award className="h-3.5 w-3.5 text-orange-500" />
            <span className="hidden md:inline">{level}</span>
            <span className="rounded-full bg-orange-500/25 px-1.5 py-0.2 font-mono text-[10px] font-bold">
              {earnedCount}
            </span>
          </GlassPillButton>

          <div ref={themeMenuRef} className="relative">
            <GlassCircleButton
              label="Switch backdrop theme"
              active={showThemes}
              onClick={() => setShowThemes((v) => !v)}
            >
              <Palette className="h-4 w-4" />
            </GlassCircleButton>

            {showThemes && (
              <div className="glass-popover glass-scroll absolute right-0 top-12 z-40 max-h-[70vh] w-72 overflow-y-auto p-3">
                <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Visual Themes
                </p>
                <div className="space-y-1.5">
                  {BACKDROP_LIST.map((theme) => {
                    const active = theme.id === backdrop;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => {
                          setBackdrop(theme.id);
                          setShowThemes(false);
                        }}
                        className={`glass-focus flex w-full items-center gap-2.5 rounded-2xl px-2.5 py-2 text-left text-xs transition ${
                          active
                            ? 'bg-orange-500/20 ring-1 ring-orange-400/60'
                            : 'hover:bg-black/5 dark:hover:bg-white/10'
                        }`}
                      >
                        <span
                          className="h-6 w-6 shrink-0 rounded-full border border-white/50 shadow-sm"
                          style={{ background: theme.backgroundStyle }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-[var(--text-primary)]">{theme.name}</div>
                          <div className="truncate text-[10px] text-[var(--text-secondary)]">
                            {theme.tagline}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <GlassCircleButton
            label="Performance, Privacy & Help"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings2 className="h-4 w-4" />
          </GlassCircleButton>
        </div>
      </div>

      {importError && (
        <div className="glass-pill mx-auto mt-1 bg-rose-500/25 px-4 py-1 text-xs text-rose-900 dark:text-rose-100">
          {importError}
        </div>
      )}
    </header>
  );
};
