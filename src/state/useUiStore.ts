import { create } from 'zustand';
import { PartCategory, PartInstance, WireInstance } from '@/parts/types';

export type ScopeTimebaseMs = 10 | 25 | 50 | 100;
export type LiteModePreference = 'auto' | 'on' | 'off';

const LITE_MODE_STORAGE_KEY = 'circuitforge_lite_mode_v1';
const AUTO_INSPECTOR_STORAGE_KEY = 'circuitforge_auto_inspector_v1';

function loadAutoInspector(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(AUTO_INSPECTOR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function loadLiteMode(): LiteModePreference {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'auto';
    const v = window.localStorage.getItem(LITE_MODE_STORAGE_KEY);
    if (v === 'auto' || v === 'on' || v === 'off') return v;
  } catch {
    // ignore storage read error
  }
  return 'auto';
}

export interface TidyPreviewState {
  nextParts: PartInstance[];
  nextWires: WireInstance[];
  movedPartsCount: number;
  routedWiresCount: number;
  scopeLabel: string;
}

interface UiStoreState {
  isShelfOpen: boolean;
  shelfCategory: PartCategory | 'all';
  shelfQuery: string;
  shelfFavoritesOnly: boolean;
  isInspectorOpen: boolean;
  inspectorTab: 'inspector' | 'checker';
  autoOpenInspectorOnSelect: boolean;
  isScopeOpen: boolean;
  scopePaused: boolean;
  scopeTimebaseMs: ScopeTimebaseMs;
  reportOpen: boolean;
  galleryOpen: boolean;
  showBreadboardConnections: boolean;
  isWireMenuOpen: boolean;
  tidyPreview: TidyPreviewState | null;
  lastTidyAppliedAt: number | null;
  liteMode: LiteModePreference;
  autoLiteActive: boolean;
  tourOpen: boolean;
  settingsOpen: boolean;

  setShelfOpen: (open: boolean) => void;
  toggleShelf: () => void;
  setShelfCategory: (cat: PartCategory | 'all') => void;
  setShelfQuery: (query: string) => void;
  setShelfFavoritesOnly: (favOnly: boolean) => void;
  setInspectorOpen: (open: boolean) => void;
  toggleInspector: () => void;
  setInspectorTab: (tab: 'inspector' | 'checker') => void;
  setAutoOpenInspectorOnSelect: (enabled: boolean) => void;
  setScopeOpen: (open: boolean) => void;
  toggleScope: () => void;
  setScopePaused: (paused: boolean) => void;
  cycleScopeTimebase: () => void;
  setReportOpen: (open: boolean) => void;
  setGalleryOpen: (galleryOpen: boolean) => void;
  setShowBreadboardConnections: (show: boolean) => void;
  toggleShowBreadboardConnections: () => void;
  setWireMenuOpen: (open: boolean) => void;
  toggleWireMenu: () => void;
  setTidyPreview: (preview: TidyPreviewState | null) => void;
  setLastTidyAppliedAt: (ts: number | null) => void;
  setLiteMode: (mode: LiteModePreference) => void;
  setAutoLiteActive: (active: boolean) => void;
  setTourOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
}

const TIMEBASE_STEPS: ScopeTimebaseMs[] = [10, 25, 50, 100];

export const useUiStore = create<UiStoreState>((set) => ({
  isShelfOpen: false,
  shelfCategory: 'all',
  shelfQuery: '',
  shelfFavoritesOnly: false,
  isInspectorOpen: false,
  inspectorTab: 'inspector',
  autoOpenInspectorOnSelect: loadAutoInspector(),
  isScopeOpen: false,
  scopePaused: false,
  scopeTimebaseMs: 25,
  reportOpen: false,
  galleryOpen: false,
  showBreadboardConnections: false,
  isWireMenuOpen: false,
  tidyPreview: null,
  lastTidyAppliedAt: null,
  liteMode: loadLiteMode(),
  autoLiteActive: false,
  tourOpen: false,
  settingsOpen: false,

  setShelfOpen: (isShelfOpen) => set({ isShelfOpen }),
  toggleShelf: () => set((s) => ({ isShelfOpen: !s.isShelfOpen })),
  setShelfCategory: (shelfCategory) => set({ shelfCategory, isShelfOpen: true, shelfFavoritesOnly: false }),
  setShelfQuery: (shelfQuery) => set({ shelfQuery }),
  setShelfFavoritesOnly: (shelfFavoritesOnly) => set({ shelfFavoritesOnly }),
  setInspectorOpen: (isInspectorOpen) => set({ isInspectorOpen }),
  toggleInspector: () => set((s) => ({ isInspectorOpen: !s.isInspectorOpen })),
  setInspectorTab: (inspectorTab) => set({ inspectorTab }),
  setAutoOpenInspectorOnSelect: (autoOpenInspectorOnSelect) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(AUTO_INSPECTOR_STORAGE_KEY, String(autoOpenInspectorOnSelect));
      }
    } catch {
      // ignore storage write errors
    }
    set({ autoOpenInspectorOnSelect });
  },
  setScopeOpen: (isScopeOpen) => set({ isScopeOpen }),
  toggleScope: () => set((s) => ({ isScopeOpen: !s.isScopeOpen })),
  setScopePaused: (scopePaused) => set({ scopePaused }),
  cycleScopeTimebase: () =>
    set((s) => {
      const idx = TIMEBASE_STEPS.indexOf(s.scopeTimebaseMs);
      return { scopeTimebaseMs: TIMEBASE_STEPS[(idx + 1) % TIMEBASE_STEPS.length] };
    }),
  setReportOpen: (reportOpen) => set({ reportOpen }),
  setGalleryOpen: (galleryOpen) => set({ galleryOpen }),
  setShowBreadboardConnections: (showBreadboardConnections) => set({ showBreadboardConnections }),
  toggleShowBreadboardConnections: () =>
    set((s) => ({ showBreadboardConnections: !s.showBreadboardConnections })),
  setWireMenuOpen: (isWireMenuOpen) => set({ isWireMenuOpen }),
  toggleWireMenu: () => set((s) => ({ isWireMenuOpen: !s.isWireMenuOpen })),
  setTidyPreview: (tidyPreview) => set({ tidyPreview }),
  setLastTidyAppliedAt: (lastTidyAppliedAt) => set({ lastTidyAppliedAt }),
  setLiteMode: (liteMode) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(LITE_MODE_STORAGE_KEY, liteMode);
      }
    } catch {
      // ignore storage write errors
    }
    set({ liteMode, autoLiteActive: liteMode === 'on' });
  },
  setAutoLiteActive: (autoLiteActive) => set({ autoLiteActive }),
  setTourOpen: (tourOpen) => set({ tourOpen }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
}));
