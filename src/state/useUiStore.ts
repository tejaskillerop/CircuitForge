import { create } from 'zustand';
import { PartCategory, PartInstance, WireInstance } from '@/parts/types';
import { ProbeEndpoint } from '@/utils/probeMeasurements';

export type ScopeTimebaseMs = 5 | 10 | 25 | 50 | 100;
export type ScopeVoltsPerDiv = 0.5 | 1 | 2 | 5;
export type MultimeterMode = 'voltage' | 'current' | 'resistance';
export type ProbeAssignmentMode =
  | 'none'
  | 'multimeter-pos'
  | 'multimeter-com'
  | 'scope-ch1'
  | 'scope-ch2';
export type LiteModePreference = 'auto' | 'on' | 'off';
export type PerformanceTier = 'auto' | 'high' | 'lite';

export function performanceTierToLiteMode(tier: PerformanceTier): LiteModePreference {
  if (tier === 'high') return 'off';
  if (tier === 'lite') return 'on';
  return 'auto';
}

export function liteModeToPerformanceTier(mode: LiteModePreference): PerformanceTier {
  if (mode === 'off') return 'high';
  if (mode === 'on') return 'lite';
  return 'auto';
}

function detectSmallScreen(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
}

const LITE_MODE_STORAGE_KEY = 'circuitforge_lite_mode_v1';
const AUTO_INSPECTOR_STORAGE_KEY = 'circuitforge_auto_inspector_v1';
const RECENT_PARTS_STORAGE_KEY = 'circuitforge_recent_parts_v1';
const REAL_WORLD_MODE_STORAGE_KEY = 'circuitforge_real_world_mode_v1';
export const LANDING_SKIP_STORAGE_KEY = 'circuitforge_landing_skip_v1';

function loadRealWorldMode(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(REAL_WORLD_MODE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function getInitialLandingOpen(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.location.hash.startsWith('#project=')) return false;
    if (window.location.search.includes('sparkyShowcase=')) return false;
    if (window.localStorage?.getItem(LANDING_SKIP_STORAGE_KEY) === '1') return false;
    return true;
  } catch {
    return true;
  }
}

function loadSkipLandingPref(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(LANDING_SKIP_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function loadRecentParts(): string[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(RECENT_PARTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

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
  shelfSubcategory: string;
  shelfQuery: string;
  shelfFavoritesOnly: boolean;
  shelfRecentOnly: boolean;
  recentPartIds: string[];
  isInspectorOpen: boolean;
  inspectorTab: 'inspector' | 'checker';
  autoOpenInspectorOnSelect: boolean;
  isScopeOpen: boolean;
  scopePaused: boolean;
  scopeTimebaseMs: ScopeTimebaseMs;
  scopeVoltsPerDiv: ScopeVoltsPerDiv;
  scopeCh1Probe: ProbeEndpoint | null;
  scopeCh2Probe: ProbeEndpoint | null;
  isMultimeterOpen: boolean;
  multimeterMode: MultimeterMode;
  multimeterPosProbe: ProbeEndpoint | null;
  multimeterComProbe: ProbeEndpoint | null;
  probeMode: ProbeAssignmentMode;
  reportOpen: boolean;
  galleryOpen: boolean;
  showBreadboardConnections: boolean;
  isWireMenuOpen: boolean;
  tidyPreview: TidyPreviewState | null;
  lastTidyAppliedAt: number | null;
  liteMode: LiteModePreference;
  autoLiteActive: boolean;
  isSmallScreen: boolean;
  smallScreenNoticeDismissed: boolean;
  tourOpen: boolean;
  settingsOpen: boolean;
  landingOpen: boolean;
  skipLandingForReturning: boolean;
  realWorldMode: boolean;
  viewMode: '2d' | '3d';

  setShelfOpen: (open: boolean) => void;
  toggleShelf: () => void;
  setShelfCategory: (cat: PartCategory | 'all') => void;
  setShelfSubcategory: (sub: string) => void;
  setShelfQuery: (query: string) => void;
  setShelfFavoritesOnly: (favOnly: boolean) => void;
  setShelfRecentOnly: (recentOnly: boolean) => void;
  recordRecentPart: (partId: string) => void;
  setInspectorOpen: (open: boolean) => void;
  toggleInspector: () => void;
  setInspectorTab: (tab: 'inspector' | 'checker') => void;
  setAutoOpenInspectorOnSelect: (enabled: boolean) => void;
  setScopeOpen: (open: boolean) => void;
  toggleScope: () => void;
  setScopePaused: (paused: boolean) => void;
  setScopeTimebase: (ms: ScopeTimebaseMs) => void;
  cycleScopeTimebase: () => void;
  setScopeVoltsPerDiv: (volts: ScopeVoltsPerDiv) => void;
  setScopeCh1Probe: (probe: ProbeEndpoint | null) => void;
  setScopeCh2Probe: (probe: ProbeEndpoint | null) => void;
  setMultimeterOpen: (open: boolean) => void;
  toggleMultimeter: () => void;
  setMultimeterMode: (mode: MultimeterMode) => void;
  setMultimeterPosProbe: (probe: ProbeEndpoint | null) => void;
  setMultimeterComProbe: (probe: ProbeEndpoint | null) => void;
  setProbeMode: (mode: ProbeAssignmentMode) => void;
  assignProbeEndpoint: (endpoint: ProbeEndpoint) => void;
  setReportOpen: (open: boolean) => void;
  setGalleryOpen: (galleryOpen: boolean) => void;
  setShowBreadboardConnections: (show: boolean) => void;
  toggleShowBreadboardConnections: () => void;
  setWireMenuOpen: (open: boolean) => void;
  toggleWireMenu: () => void;
  setTidyPreview: (preview: TidyPreviewState | null) => void;
  setLastTidyAppliedAt: (ts: number | null) => void;
  setLiteMode: (mode: LiteModePreference) => void;
  setPerformanceTier: (tier: PerformanceTier) => void;
  setAutoLiteActive: (active: boolean) => void;
  setIsSmallScreen: (small: boolean) => void;
  dismissSmallScreenNotice: () => void;
  setTourOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setLandingOpen: (open: boolean) => void;
  enterWorkspace: (skipFutureVisits?: boolean) => void;
  openLandingPage: () => void;
  setRealWorldMode: (enabled: boolean) => void;
  setViewMode: (mode: '2d' | '3d') => void;
  toggleViewMode: () => void;
}

const TIMEBASE_STEPS: ScopeTimebaseMs[] = [5, 10, 25, 50, 100];

export const useUiStore = create<UiStoreState>((set) => ({
  isShelfOpen: false,
  shelfCategory: 'all',
  shelfSubcategory: 'all',
  shelfQuery: '',
  shelfFavoritesOnly: false,
  shelfRecentOnly: false,
  recentPartIds: loadRecentParts(),
  isInspectorOpen: false,
  inspectorTab: 'inspector',
  autoOpenInspectorOnSelect: loadAutoInspector(),
  isScopeOpen: false,
  scopePaused: false,
  scopeTimebaseMs: 25,
  scopeVoltsPerDiv: 1,
  scopeCh1Probe: null,
  scopeCh2Probe: null,
  isMultimeterOpen: false,
  multimeterMode: 'voltage',
  multimeterPosProbe: null,
  multimeterComProbe: null,
  probeMode: 'none',
  reportOpen: false,
  galleryOpen: false,
  showBreadboardConnections: false,
  isWireMenuOpen: false,
  tidyPreview: null,
  lastTidyAppliedAt: null,
  liteMode: loadLiteMode(),
  autoLiteActive: detectSmallScreen(),
  isSmallScreen: detectSmallScreen(),
  smallScreenNoticeDismissed: false,
  tourOpen: false,
  settingsOpen: false,
  landingOpen: getInitialLandingOpen(),
  skipLandingForReturning: loadSkipLandingPref(),
  realWorldMode: loadRealWorldMode(),
  viewMode: '2d',

  setShelfOpen: (isShelfOpen) => set({ isShelfOpen }),
  toggleShelf: () => set((s) => ({ isShelfOpen: !s.isShelfOpen })),
  setShelfCategory: (shelfCategory) =>
    set({
      shelfCategory,
      shelfSubcategory: 'all',
      isShelfOpen: true,
      shelfFavoritesOnly: false,
      shelfRecentOnly: false,
    }),
  setShelfSubcategory: (shelfSubcategory) =>
    set({ shelfSubcategory, isShelfOpen: true, shelfFavoritesOnly: false, shelfRecentOnly: false }),
  setShelfQuery: (shelfQuery) => set({ shelfQuery }),
  setShelfFavoritesOnly: (shelfFavoritesOnly) =>
    set({ shelfFavoritesOnly, shelfRecentOnly: false }),
  setShelfRecentOnly: (shelfRecentOnly) =>
    set({ shelfRecentOnly, shelfFavoritesOnly: false }),
  recordRecentPart: (partId) =>
    set((s) => {
      const next = [partId, ...s.recentPartIds.filter((id) => id !== partId)].slice(0, 20);
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(RECENT_PARTS_STORAGE_KEY, JSON.stringify(next));
        }
      } catch {
        // ignore storage errors
      }
      return { recentPartIds: next };
    }),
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
  setScopeTimebase: (scopeTimebaseMs) => set({ scopeTimebaseMs }),
  cycleScopeTimebase: () =>
    set((s) => {
      const idx = TIMEBASE_STEPS.indexOf(s.scopeTimebaseMs);
      return { scopeTimebaseMs: TIMEBASE_STEPS[(idx + 1) % TIMEBASE_STEPS.length] };
    }),
  setScopeVoltsPerDiv: (scopeVoltsPerDiv) => set({ scopeVoltsPerDiv }),
  setScopeCh1Probe: (scopeCh1Probe) => set({ scopeCh1Probe }),
  setScopeCh2Probe: (scopeCh2Probe) => set({ scopeCh2Probe }),
  setMultimeterOpen: (isMultimeterOpen) => set({ isMultimeterOpen }),
  toggleMultimeter: () => set((s) => ({ isMultimeterOpen: !s.isMultimeterOpen })),
  setMultimeterMode: (multimeterMode) => set({ multimeterMode }),
  setMultimeterPosProbe: (multimeterPosProbe) => set({ multimeterPosProbe }),
  setMultimeterComProbe: (multimeterComProbe) => set({ multimeterComProbe }),
  setProbeMode: (probeMode) => set({ probeMode }),
  assignProbeEndpoint: (endpoint) =>
    set((s) => {
      if (s.probeMode === 'multimeter-pos') {
        return { multimeterPosProbe: endpoint, probeMode: 'none' };
      }
      if (s.probeMode === 'multimeter-com') {
        return { multimeterComProbe: endpoint, probeMode: 'none' };
      }
      if (s.probeMode === 'scope-ch1') {
        return { scopeCh1Probe: endpoint, probeMode: 'none' };
      }
      if (s.probeMode === 'scope-ch2') {
        return { scopeCh2Probe: endpoint, probeMode: 'none' };
      }
      return { probeMode: 'none' };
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
    set((s) => ({
      liteMode,
      autoLiteActive: liteMode === 'on' || (liteMode === 'auto' && s.isSmallScreen),
    }));
  },
  setPerformanceTier: (tier) => {
    const liteMode = performanceTierToLiteMode(tier);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(LITE_MODE_STORAGE_KEY, liteMode);
      }
    } catch {
      // ignore storage write errors
    }
    set((s) => ({
      liteMode,
      autoLiteActive: liteMode === 'on' || (liteMode === 'auto' && s.isSmallScreen),
    }));
  },
  setAutoLiteActive: (autoLiteActive) => set({ autoLiteActive }),
  setIsSmallScreen: (isSmallScreen) =>
    set((s) => ({
      isSmallScreen,
      autoLiteActive: isSmallScreen && s.liteMode === 'auto' ? true : s.autoLiteActive,
    })),
  dismissSmallScreenNotice: () => set({ smallScreenNoticeDismissed: true }),
  setTourOpen: (tourOpen) => set({ tourOpen }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  setLandingOpen: (landingOpen) => set({ landingOpen }),
  enterWorkspace: (skipFutureVisits = true) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        if (skipFutureVisits) {
          window.localStorage.setItem(LANDING_SKIP_STORAGE_KEY, '1');
        } else {
          window.localStorage.removeItem(LANDING_SKIP_STORAGE_KEY);
        }
      }
    } catch {
      // ignore storage write errors
    }
    set({ landingOpen: false, skipLandingForReturning: Boolean(skipFutureVisits) });
  },
  openLandingPage: () => set({ landingOpen: true }),
  setRealWorldMode: (realWorldMode) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(REAL_WORLD_MODE_STORAGE_KEY, String(realWorldMode));
      }
    } catch {
      // ignore storage write errors
    }
    set({ realWorldMode });
  },
  setViewMode: (viewMode) => set({ viewMode }),
  toggleViewMode: () => set((s) => ({ viewMode: s.viewMode === '2d' ? '3d' : '2d' })),
}));
