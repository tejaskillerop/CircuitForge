import React, { Suspense, lazy, useEffect } from 'react';
import { BACKDROP_THEMES } from './themes';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { useUiStore } from '@/state/useUiStore';
import { useBadgeStore } from '@/state/useBadgeStore';
import { readSharedProjectFromHash } from '@/state/shareUrl';
import { MINOR_EXAMPLES } from '@/examples';
import { handleWorkspaceKeyDown } from '@/utils/keyboard';
import { TopNavPill } from '@/components/layout/TopNavPill';
import { SpatialSideRail } from '@/components/layout/SpatialSideRail';
import { PartsShelf } from '@/components/shelf/PartsShelf';
import { CircuitCanvas } from '@/components/canvas/CircuitCanvas';
import { RightInspector } from '@/components/inspector/RightInspector';
import { BottomDock } from '@/components/layout/BottomDock';
import { TOUR_STORAGE_KEY } from '@/components/onboarding/WelcomeTourModal';
import { startProactiveVoiceMonitor } from '@/mentor/proactiveVoice';

const CodeEditorDrawer = lazy(() =>
  import('@/components/code/CodeEditorDrawer').then((m) => ({ default: m.CodeEditorDrawer }))
);
const SerialMonitorPanel = lazy(() =>
  import('@/components/code/SerialMonitorPanel').then((m) => ({ default: m.SerialMonitorPanel }))
);
const OscilloscopePanel = lazy(() =>
  import('@/components/telemetry/OscilloscopePanel').then((m) => ({ default: m.OscilloscopePanel }))
);
const MultimeterPanel = lazy(() =>
  import('@/components/telemetry/MultimeterPanel').then((m) => ({ default: m.MultimeterPanel }))
);
const MentorChatDrawer = lazy(() =>
  import('@/components/mentor/MentorChatDrawer').then((m) => ({ default: m.MentorChatDrawer }))
);
const ProfileBadgesModal = lazy(() =>
  import('@/components/badges/ProfileBadgesModal').then((m) => ({ default: m.ProfileBadgesModal }))
);
const BadgeUnlockToast = lazy(() =>
  import('@/components/badges/ProfileBadgesModal').then((m) => ({ default: m.BadgeUnlockToast }))
);
const ResultReportModal = lazy(() =>
  import('@/components/report/ResultReportModal').then((m) => ({ default: m.ResultReportModal }))
);
const LandingGalleryModal = lazy(() =>
  import('@/components/landing/LandingGalleryModal').then((m) => ({ default: m.LandingGalleryModal }))
);
const WelcomeTourModal = lazy(() =>
  import('@/components/onboarding/WelcomeTourModal').then((m) => ({ default: m.WelcomeTourModal }))
);
const SparkyCharacterLayer = lazy(() =>
  import('@/components/sparky/SparkyCharacterLayer').then((m) => ({ default: m.SparkyCharacterLayer }))
);
const SparkyLiveHud = lazy(() =>
  import('@/components/sparky/SparkyLiveHud').then((m) => ({ default: m.SparkyLiveHud }))
);
const SparkyGamesModal = lazy(() =>
  import('@/components/sparky/SparkyGamesModal').then((m) => ({ default: m.SparkyGamesModal }))
);
const SparkyControlMenu = lazy(() =>
  import('@/components/sparky/SparkyControlMenu').then((m) => ({ default: m.SparkyControlMenu }))
);
const SparkyShowcaseSheet = lazy(() =>
  import('@/components/sparky/SparkyShowcaseSheet').then((m) => ({ default: m.SparkyShowcaseSheet }))
);
const SettingsPrivacyModal = lazy(() =>
  import('@/components/safety/SettingsPrivacyModal').then((m) => ({
    default: m.SettingsPrivacyModal,
  }))
);
const LandingPage = lazy(() =>
  import('@/components/landing/LandingPage').then((m) => ({
    default: m.LandingPage,
  }))
);
const Circuit3DViewer = lazy(() =>
  import('@/components/viewer3d/Circuit3DViewer').then((m) => ({
    default: m.Circuit3DViewer,
  }))
);

export const App: React.FC = () => {
  const backdropId = useCircuitStore((s) => s.backdrop);
  const selectedPartIds = useCircuitStore((s) => s.selectedPartIds);
  const theme = BACKDROP_THEMES[backdropId];

  const reportOpen = useUiStore((s) => s.reportOpen);
  const galleryOpen = useUiStore((s) => s.galleryOpen);
  const isScopeOpen = useUiStore((s) => s.isScopeOpen);
  const isMultimeterOpen = useUiStore((s) => s.isMultimeterOpen);
  const liteMode = useUiStore((s) => s.liteMode);
  const autoLiteActive = useUiStore((s) => s.autoLiteActive);
  const isSmallScreen = useUiStore((s) => s.isSmallScreen);
  const smallScreenNoticeDismissed = useUiStore((s) => s.smallScreenNoticeDismissed);
  const autoOpenInspectorOnSelect = useUiStore((s) => s.autoOpenInspectorOnSelect);
  const tourOpen = useUiStore((s) => s.tourOpen);
  const settingsOpen = useUiStore((s) => s.settingsOpen);
  const landingOpen = useUiStore((s) => s.landingOpen);
  const viewMode = useUiStore((s) => s.viewMode);
  const setReportOpen = useUiStore((s) => s.setReportOpen);
  const setGalleryOpen = useUiStore((s) => s.setGalleryOpen);
  const setAutoLiteActive = useUiStore((s) => s.setAutoLiteActive);
  const setIsSmallScreen = useUiStore((s) => s.setIsSmallScreen);
  const dismissSmallScreenNotice = useUiStore((s) => s.dismissSmallScreenNotice);
  const setInspectorOpen = useUiStore((s) => s.setInspectorOpen);
  const setTourOpen = useUiStore((s) => s.setTourOpen);
  const setSettingsOpen = useUiStore((s) => s.setSettingsOpen);

  useEffect(() => {
    if (autoOpenInspectorOnSelect && selectedPartIds.length > 0) {
      setInspectorOpen(true);
    }
  }, [autoOpenInspectorOnSelect, selectedPartIds, setInspectorOpen]);

  const isCodeDrawerOpen = useSimulationStore((s) => s.isCodeDrawerOpen);
  const isSerialOpen = useSimulationStore((s) => s.isSerialOpen);
  const isMentorOpen = useSimulationStore((s) => s.isMentorOpen);
  const isProfileOpen = useBadgeStore((s) => s.isProfileOpen);
  const recentBadgeToast = useBadgeStore((s) => s.recentBadgeToast);

  const isLiteEffective = liteMode === 'on' || (liteMode === 'auto' && autoLiteActive);

  useEffect(() => {
    const shared = readSharedProjectFromHash();
    if (shared) {
      useCircuitStore.getState().loadProject(shared, false);
      useCircuitStore.getState().resetViewport();
      return;
    }
    try {
      if (typeof window !== 'undefined' && !window.localStorage.getItem(TOUR_STORAGE_KEY)) {
        if (useCircuitStore.getState().parts.length === 0 && MINOR_EXAMPLES[0]) {
          useCircuitStore.getState().loadProject(MINOR_EXAMPLES[0].project, false);
          useCircuitStore.getState().resetViewport();
        }
        setTourOpen(true);
      }
    } catch {
      // ignore storage errors
    }
  }, [setTourOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncSmallScreen = () => setIsSmallScreen(window.innerWidth < 768);
    syncSmallScreen();
    window.addEventListener('resize', syncSmallScreen, { passive: true });
    return () => window.removeEventListener('resize', syncSmallScreen);
  }, [setIsSmallScreen]);

  useEffect(() => {
    if (liteMode !== 'auto' || typeof requestAnimationFrame === 'undefined') return;
    let rafId = 0;
    let frames = 0;
    let windowStart = performance.now();
    let lowWindows = 0;

    const tick = (now: number) => {
      frames += 1;
      const elapsed = now - windowStart;
      if (elapsed >= 650) {
        const fps = (frames * 1000) / elapsed;
        if (fps < 44) {
          lowWindows += 1;
          if (lowWindows >= 2 || fps < 28) {
            setAutoLiteActive(true);
          }
        } else {
          lowWindows = 0;
        }
        frames = 0;
        windowStart = now;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [liteMode, setAutoLiteActive]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      handleWorkspaceKeyDown(e);
    };

    window.addEventListener('keydown', onKeyDown);
    const stopProactiveVoice = startProactiveVoiceMonitor();
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      stopProactiveVoice();
    };
  }, []);

  const showcaseMode =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('sparkyShowcase')
      : null;

  if (showcaseMode) {
    return (
      <Suspense fallback={null}>
        <SparkyShowcaseSheet mode={showcaseMode} />
      </Suspense>
    );
  }

  if (landingOpen) {
    return (
      <Suspense fallback={null}>
        <LandingPage />
      </Suspense>
    );
  }

  return (
    <div
      data-theme={theme.isDark ? 'dark' : 'light'}
      data-backdrop={theme.id}
      data-lite={isLiteEffective ? 'true' : 'false'}
      className={`${theme.isDark ? 'dark ' : ''}relative flex h-screen w-screen flex-col overflow-hidden p-2.5 sm:p-3.5`}
      style={{ background: theme.backgroundStyle, ...(theme.cssVars as React.CSSProperties) }}
    >
      {/* Dreamy ambient blurred orbs behind the floating glass workspace (disabled in Lite Mode) */}
      {!isLiteEffective && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {theme.orbs.map((orb, idx) => (
            <div
              key={idx}
              className="absolute rounded-full blur-[90px]"
              style={{
                background: orb.color,
                width: orb.size,
                height: orb.size,
                top: orb.top,
                bottom: orb.bottom,
                left: orb.left,
                right: orb.right,
              }}
            />
          ))}
        </div>
      )}

      {/* Floating Glass Top Pill */}
      <TopNavPill
        onOpenReport={() => setReportOpen(true)}
        onOpenGallery={() => setGalleryOpen(true)}
      />

      {/* Friendly small-screen / phone recommendation banner (starts in Lite mode automatically) */}
      {isSmallScreen && !smallScreenNoticeDismissed && (
        <div
          data-testid="small-screen-banner"
          role="status"
          className="glass-pill relative z-20 mx-auto mt-1.5 flex max-w-full items-center gap-2 px-3 py-1 text-[11px] text-amber-950 dark:text-amber-200"
        >
          <span>
            Small screen detected — running in <strong>Lite mode</strong>. A laptop is recommended for full circuit building.
          </span>
          <button
            type="button"
            aria-label="Dismiss small screen recommendation"
            onClick={dismissSmallScreenNotice}
            className="rounded-full px-1.5 py-0.5 text-xs font-bold hover:bg-white/15"
          >
            ×
          </button>
        </div>
      )}

      {/* Full-bleed Canvas Area with Left Rail & Floating On-Demand Side Panels */}
      <main className="relative z-10 my-2.5 flex min-h-0 flex-1 gap-2.5 sm:gap-3">
        <SpatialSideRail />
        <div className="min-w-0 flex-1">
          {viewMode === '3d' ? (
            <Suspense
              fallback={
                <div className="glass-panel flex h-full w-full items-center justify-center text-xs text-[var(--text-secondary)]">
                  Loading 3D Workbench…
                </div>
              }
            >
              <Circuit3DViewer />
            </Suspense>
          ) : (
            <CircuitCanvas />
          )}
        </div>
        <PartsShelf />
        <RightInspector />
      </main>

      {/* Floating Glass Bottom Dock */}
      <BottomDock />

      {/* Lazy-loaded heavy overlays (only downloaded & mounted when opened) */}
      <Suspense fallback={null}>
        {viewMode === '2d' && <SparkyCharacterLayer />}
        <SparkyLiveHud />
        <SparkyGamesModal />
        <SparkyControlMenu />
        {isCodeDrawerOpen && <CodeEditorDrawer />}
        {isSerialOpen && <SerialMonitorPanel />}
        {isScopeOpen && <OscilloscopePanel />}
        {isMultimeterOpen && <MultimeterPanel />}
        {isMentorOpen && <MentorChatDrawer />}
        {isProfileOpen && <ProfileBadgesModal />}
        {recentBadgeToast && <BadgeUnlockToast />}
        {reportOpen && <ResultReportModal open={reportOpen} onClose={() => setReportOpen(false)} />}
        {galleryOpen && <LandingGalleryModal open={galleryOpen} onClose={() => setGalleryOpen(false)} />}
        {tourOpen && <WelcomeTourModal open={tourOpen} onClose={() => setTourOpen(false)} />}
        {settingsOpen && (
          <SettingsPrivacyModal
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            onOpenTour={() => setTourOpen(true)}
          />
        )}
      </Suspense>
    </div>
  );
};

export default App;
