import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Check, Sparkles, Wrench, X } from 'lucide-react';
import { getPartDefinition } from '@/parts/registry';
import { getPinWorldPosition } from '@/utils/geometry';
import { buildQuickFixForDiagnostic } from '@/mentor/fixActions';
import { getCircuitMentorSnapshot } from '@/mentor/mentorHook';
import { sparkyVoice } from '@/mentor/voiceEngine';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { useBadgeStore } from '@/state/useBadgeStore';
import { useUiStore } from '@/state/useUiStore';
import {
  SPARKY_SIZE_PX,
  useSparkyLiveStore,
} from '@/state/useSparkyLiveStore';
import { resolveSparkyFace } from './sparkyFaces';
import { Sparky2DLite } from './Sparky2DLite';

const Sparky3DCanvas = lazy(() =>
  import('./Sparky3DCanvas').then((m) => ({ default: m.Sparky3DCanvas }))
);

function worldToScreen(worldX: number, worldY: number, viewport: { x: number; y: number; zoom: number }): { x: number; y: number } {
  if (typeof document === 'undefined') return { x: worldX, y: worldY };
  const svg = document.querySelector('svg[aria-label="CircuitForge Schematic Canvas"]');
  const rect = svg?.getBoundingClientRect();
  if (!rect) return { x: worldX, y: worldY };
  return {
    x: rect.left + viewport.x + worldX * viewport.zoom,
    y: rect.top + viewport.y + worldY * viewport.zoom,
  };
}

/**
 * Floating transparent mascot layer rendered above the app.
 * Uses strict circular hitbox passthrough so pins, wires, and buttons stay unblocked.
 */
const STATIC_VIEWPORT = { x: 0, y: 0, zoom: 1 };

export const SparkyCharacterLayer: React.FC = () => {
  const reducedMotion = Boolean(useReducedMotion());
  const visible = useSparkyLiveStore((s) => s.visible);
  const size = useSparkyLiveStore((s) => s.size);
  const mood = useSparkyLiveStore((s) => s.mood);
  const faceOverride = useSparkyLiveStore((s) => s.faceOverride);
  const posX = useSparkyLiveStore((s) => s.posX);
  const posY = useSparkyLiveStore((s) => s.posY);
  const userPinnedPos = useSparkyLiveStore((s) => s.userPinnedPos);
  const anchor = useSparkyLiveStore((s) => s.anchor);
  const pointerHighlight = useSparkyLiveStore((s) => s.pointerHighlight);
  const bubbleText = useSparkyLiveStore((s) => s.bubbleText);
  const pendingFix = useSparkyLiveStore((s) => s.pendingFix);
  const callState = useSparkyLiveStore((s) => s.callState);

  const setMood = useSparkyLiveStore((s) => s.setMood);
  const setQuotaLow = useSparkyLiveStore((s) => s.setQuotaLow);
  const setPosition = useSparkyLiveStore((s) => s.setPosition);
  const setAnchor = useSparkyLiveStore((s) => s.setAnchor);
  const setBubbleText = useSparkyLiveStore((s) => s.setBubbleText);
  const proposeFix = useSparkyLiveStore((s) => s.proposeFix);
  const confirmPendingFix = useSparkyLiveStore((s) => s.confirmPendingFix);
  const dismissPendingFix = useSparkyLiveStore((s) => s.dismissPendingFix);
  const toggleMenu = useSparkyLiveStore((s) => s.toggleMenu);

  const parts = useCircuitStore((s) => s.parts);
  const wires = useCircuitStore((s) => s.wires);
  const isRunning = useCircuitStore((s) => s.isRunning);
  const activeTool = useCircuitStore((s) => s.activeTool);
  const viewport = useCircuitStore((s) =>
    anchor?.partInstanceId ? s.viewport : STATIC_VIEWPORT
  );

  const snapshot = useSimulationStore((s) => s.snapshot);
  const diagnostics = useSimulationStore((s) => s.diagnostics);
  const setMentorHighlight = useSimulationStore((s) => s.setMentorHighlight);
  const recentBadgeToast = useBadgeStore((s) => s.recentBadgeToast);

  const liteMode = useUiStore((s) => s.liteMode);
  const autoLiteActive = useUiStore((s) => s.autoLiteActive);
  const setAutoLiteActive = useUiStore((s) => s.setAutoLiteActive);
  const isLiteEffective = liteMode === 'on' || (liteMode === 'auto' && autoLiteActive);

  const [webglBroken, setWebglBroken] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ px: number; py: number; sx: number; sy: number; moved: boolean } | null>(null);
  const cheeredFirstRunRef = useRef(false);
  const idleTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sizePx = SPARKY_SIZE_PX[size];
  const hitboxPx = Math.round(sizePx * 0.88);

  // Sync voice events -> Sparky talking / warning / celebrating moods
  useEffect(() => {
    return sparkyVoice.subscribeEvents((ev) => {
      if (ev.type === 'speaking-started') {
        setMood('talking');
      } else if (ev.type === 'speaking-stopped') {
        const s = useSparkyLiveStore.getState();
        setMood(s.callState === 'listening' ? 'curious' : s.quotaLow ? 'low_battery' : 'sitting');
      } else if (ev.type === 'warning') {
        setMood('worried');
      } else if (ev.type === 'cheer') {
        setMood('celebrating');
      } else if (ev.type === 'listening-started') {
        setMood('curious');
      }
    });
  }, [setMood]);

  // Listen for UI / Sparky Cloud mascot signals (thinking doubt, quota low_battery, build finished celebrate)
  useEffect(() => {
    const onSignal = (ev: Event) => {
      const detail = (ev as CustomEvent<{ type?: string }>).detail;
      if (!detail?.type) return;
      if (detail.type === 'quota-low') {
        setQuotaLow(true);
        setMood('low_battery');
        setBubbleText('Sparky Cloud daily battery is running low — using offline checks!');
      } else if (detail.type === 'thinking-start') {
        setMood('doubtful');
      } else if (detail.type === 'thinking-end') {
        const s = useSparkyLiveStore.getState();
        if (s.mood === 'doubtful' || s.mood === 'thinking') {
          setMood(s.quotaLow ? 'low_battery' : 'sitting');
        }
      } else if (detail.type === 'build-finished') {
        setMood('celebrating');
        setBubbleText('Build complete! Everything wired and checked!');
        setTimeout(() => {
          const s = useSparkyLiveStore.getState();
          if (s.mood === 'celebrating') setMood('happy');
        }, 3600);
      }
    };
    window.addEventListener('circuitforge:sparky-signal', onSignal);
    return () => window.removeEventListener('circuitforge:sparky-signal', onSignal);
  }, [setMood, setQuotaLow, setBubbleText]);

  // Idle sleeping after 45s without user activity
  useEffect(() => {
    const bumpActivity = () => {
      if (idleTimeoutRef.current) clearTimeout(idleTimeoutRef.current);
      if (useSparkyLiveStore.getState().mood === 'sleeping') {
        setMood('waving');
        setTimeout(() => {
          if (useSparkyLiveStore.getState().mood === 'waving') setMood('sitting');
        }, 1200);
      }
      idleTimeoutRef.current = setTimeout(() => {
        const s = useSparkyLiveStore.getState();
        if (s.callState === 'idle' && !s.pendingFix) {
          setMood('sleeping');
        }
      }, 45_000);
    };

    window.addEventListener('pointerdown', bumpActivity, { passive: true });
    window.addEventListener('keydown', bumpActivity, { passive: true });
    bumpActivity();
    return () => {
      window.removeEventListener('pointerdown', bumpActivity);
      window.removeEventListener('keydown', bumpActivity);
      if (idleTimeoutRef.current) clearTimeout(idleTimeoutRef.current);
    };
  }, [setMood]);

  // Gentle edge patrol walk when resting at default corner
  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;
    let direction = -1;
    const timer = setInterval(() => {
      const s = useSparkyLiveStore.getState();
      if (
        s.userPinnedPos ||
        s.anchor ||
        s.callState !== 'idle' ||
        (s.mood !== 'sitting' && s.mood !== 'idle')
      ) {
        return;
      }
      setMood('walking');
      const nextX = Math.max(
        110,
        Math.min(window.innerWidth - 110, s.posX + direction * 46)
      );
      direction *= -1;
      setPosition(nextX, s.posY, false);
      setTimeout(() => {
        const cur = useSparkyLiveStore.getState();
        if (cur.mood === 'walking') setMood('sitting');
      }, 2100);
    }, 15_000);
    return () => clearInterval(timer);
  }, [reducedMotion, setMood, setPosition]);

  // React to hot parts (fanning), diagnostics (worried + propose fix), and badge celebration
  useEffect(() => {
    if (callState !== 'idle') return;

    // 1. Check hot or burned-out components -> fan near hot part!
    if (isRunning && snapshot) {
      for (const p of parts) {
        const ps = snapshot.partStates[p.instanceId];
        if (!ps) continue;
        const def = getPartDefinition(p.partId);
        const reading = def?.getLiveReading?.(ps, p);
        const isBurnedOrHot =
          (ps.powerWatts > 0.25 && p.partId === 'resistor') ||
          Boolean(reading?.burnedOut) ||
          ps.powerWatts > 0.65;
        if (isBurnedOrHot) {
          setMood('fanning');
          setAnchor({ partInstanceId: p.instanceId, reason: 'hot' }, { partInstanceIds: [p.instanceId], pinRefs: [] });
          setBubbleText(reading?.burnedOut ? 'Whoa, that part overheated!' : 'Whew — that part is running hot!');
          return;
        }
      }
    }

    // 2. Check critical diagnostics -> worried + point + offer 1-click ask-first fix!
    const errDiag = diagnostics.find((d) => d.severity === 'error');
    if (errDiag) {
      const mentorSnap = getCircuitMentorSnapshot();
      const fix = buildQuickFixForDiagnostic(errDiag, mentorSnap);
      const targetPartId = errDiag.partInstanceIds[0];
      const highlight = {
        partInstanceIds: errDiag.partInstanceIds,
        pinRefs: errDiag.pinRefs,
        wireIds: errDiag.wireIds,
      };
      setMood('worried');
      setAnchor({ partInstanceId: targetPartId, pinRef: errDiag.pinRefs[0], reason: 'error' }, highlight);
      setBubbleText(errDiag.title);
      if (fix) {
        proposeFix(errDiag, fix, highlight);
      }
      return;
    }

    dismissPendingFix();

    // 3. First healthy working circuit cheer (happy jump + glad smile)!
    if (
      isRunning &&
      parts.length >= 2 &&
      wires.length >= 2 &&
      diagnostics.length === 0 &&
      !cheeredFirstRunRef.current &&
      snapshot &&
      Object.values(snapshot.wireMetrics).some((w) => Math.abs(w.current) >= 0.0001)
    ) {
      cheeredFirstRunRef.current = true;
      setMood('jumping');
      setBubbleText('Circuit is live and clean! Nice work!');
      setTimeout(() => {
        if (useSparkyLiveStore.getState().mood === 'jumping') setMood('happy');
      }, 1700);
      setTimeout(() => {
        if (useSparkyLiveStore.getState().mood === 'happy') setMood('sitting');
      }, 4200);
    }
  }, [
    isRunning,
    parts,
    wires,
    snapshot,
    diagnostics,
    callState,
    setMood,
    setAnchor,
    setBubbleText,
    proposeFix,
    dismissPendingFix,
  ]);

  // Badge celebration dance!
  useEffect(() => {
    if (!recentBadgeToast) return;
    setMood('celebrating');
    setBubbleText('Badge unlocked! Victory dance!');
    const timer = setTimeout(() => {
      if (useSparkyLiveStore.getState().mood === 'celebrating') setMood('happy');
    }, 3500);
    return () => clearTimeout(timer);
  }, [recentBadgeToast, setMood, setBubbleText]);

  // Sync Sparky screen coordinates: sit near target part or dodge wires when user is wiring!
  useEffect(() => {
    if (userPinnedPos || dragging || typeof window === 'undefined') return;

    // Dodge center canvas immediately if user is in Wire Mode!
    if (activeTool === 'wire') {
      setPosition(Math.max(100, window.innerWidth - 95), Math.max(130, window.innerHeight - 155), false);
      return;
    }

    if (anchor?.partInstanceId) {
      const target = parts.find((p) => p.instanceId === anchor.partInstanceId);
      if (target) {
        const def = getPartDefinition(target.partId);
        const w = def?.width ?? 100;
        const h = def?.height ?? 60;
        const scr = worldToScreen(target.x + w, target.y - 16, viewport);
        const clampedX = Math.max(85, Math.min(window.innerWidth - 95, scr.x + sizePx * 0.45));
        const clampedY = Math.max(115, Math.min(window.innerHeight - 155, scr.y + h * 0.25));
        setPosition(clampedX, clampedY, false);
        return;
      }
    }

    // Gentle default corner perch above bottom dock
    setPosition(Math.max(110, window.innerWidth - 110), Math.max(150, window.innerHeight - 165), false);
  }, [activeTool, anchor, parts, viewport, sizePx, userPinnedPos, dragging, setPosition]);

  if (!visible) return null;

  // Compute screen coordinates for SVG pointer arrow to exact part/pin/wire
  let arrowTargetScreen: { x: number; y: number } | null = null;
  if (pointerHighlight) {
    if (pointerHighlight.pinRefs.length > 0) {
      const pinRef = pointerHighlight.pinRefs[0];
      const p = parts.find((x) => x.instanceId === pinRef.partInstanceId);
      const def = p ? getPartDefinition(p.partId) : undefined;
      const pin = def?.pins.find((pn) => pn.id === pinRef.pinId);
      if (p && def && pin) {
        const worldPos = getPinWorldPosition(p, def, pin);
        arrowTargetScreen = worldToScreen(worldPos.x, worldPos.y, viewport);
      }
    } else if (pointerHighlight.partInstanceIds.length > 0) {
      const p = parts.find((x) => x.instanceId === pointerHighlight.partInstanceIds[0]);
      const def = p ? getPartDefinition(p.partId) : undefined;
      if (p && def) {
        arrowTargetScreen = worldToScreen(p.x + def.width / 2, p.y + def.height / 2, viewport);
      }
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = { px: e.clientX, py: e.clientY, sx: posX, sy: posY, moved: false };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.px;
    const dy = e.clientY - dragStartRef.current.py;
    if (Math.hypot(dx, dy) > 4) dragStartRef.current.moved = true;
    const nx = Math.max(54, Math.min(window.innerWidth - 54, dragStartRef.current.sx + dx));
    const ny = Math.max(74, Math.min(window.innerHeight - 95, dragStartRef.current.sy + dy));
    setPosition(nx, ny, true);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setDragging(false);
    const wasClick = dragStartRef.current && !dragStartRef.current.moved;
    dragStartRef.current = null;
    if (wasClick) {
      toggleMenu();
    }
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
      data-testid="sparky-live-layer"
    >
      {/* Animated dashed pointer arrow to exact highlighted pin/part */}
      {arrowTargetScreen && (
        <svg className="pointer-events-none fixed inset-0 h-full w-full" aria-hidden="true">
          <line
            x1={posX}
            y1={posY - sizePx * 0.15}
            x2={arrowTargetScreen.x}
            y2={arrowTargetScreen.y}
            stroke="#ff6b3d"
            strokeWidth="2.4"
            strokeDasharray="6 4"
            strokeLinecap="round"
            opacity="0.85"
          />
          <circle cx={arrowTargetScreen.x} cy={arrowTargetScreen.y} r="6" fill="none" stroke="#ff6b3d" strokeWidth="2.4" />
        </svg>
      )}

      {/* Positioned Character Anchor Stage (strictly non-blocking container) */}
      <div
        className="pointer-events-none fixed flex flex-col items-center"
        style={{
          left: posX - sizePx / 2,
          top: posY - sizePx / 2,
          width: sizePx,
          transition: dragging || reducedMotion ? 'none' : 'left 420ms cubic-bezier(0.22,1,0.36,1), top 420ms cubic-bezier(0.22,1,0.36,1)',
        }}
      >
        {/* Optional Compact Speech / Fix Prompt Bubble */}
        {(bubbleText || pendingFix || mood === 'sleeping') && (
          <div
            className="pointer-events-auto mb-1 w-56 max-w-[230px] rounded-2xl border border-white/45 bg-slate-900/90 px-3 py-2 text-[11px] text-white shadow-xl backdrop-blur-md"
            style={{ transform: 'translateY(-4px)' }}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="font-medium leading-snug">
                {mood === 'sleeping' && !pendingFix
                  ? 'Zzz... tap or wire anytime to wake me!'
                  : bubbleText}
              </span>
              <button
                type="button"
                aria-label="Dismiss Sparky bubble"
                onClick={() => {
                  setBubbleText(null);
                  dismissPendingFix();
                  setMentorHighlight(null);
                }}
                className="shrink-0 rounded-full p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </div>

            {pendingFix && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    confirmPendingFix();
                    setMentorHighlight(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-orange-400"
                >
                  <Wrench className="h-2.5 w-2.5" />
                  <span>{pendingFix.label.replace('Apply Fix: ', 'Fix: ')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    dismissPendingFix();
                    setBubbleText('Got it — keeping your circuit as-is!');
                  }}
                  className="rounded-full border border-white/25 px-2 py-1 text-[10px] text-slate-200 hover:bg-white/10"
                >
                  Not now
                </button>
              </div>
            )}
          </div>
        )}

        {/* Transparent visual layer + Tight circular interactive hitbox inside body only */}
        <div
          data-sparky-mood={mood}
          data-sparky-face={resolveSparkyFace(mood, faceOverride)}
          className="pointer-events-none relative flex items-center justify-center"
          style={{ width: sizePx, height: sizePx }}
        >
          {isLiteEffective || webglBroken ? (
            <Sparky2DLite
              mood={mood}
              faceOverride={faceOverride}
              sizePx={sizePx}
              reducedMotion={reducedMotion}
            />
          ) : (
            <Suspense
              fallback={
                <Sparky2DLite
                  mood={mood}
                  faceOverride={faceOverride}
                  sizePx={sizePx}
                  reducedMotion={reducedMotion}
                />
              }
            >
              <Sparky3DCanvas
                mood={mood}
                faceOverride={faceOverride}
                sizePx={sizePx}
                reducedMotion={reducedMotion}
                sparkyCenter={{ x: posX, y: posY }}
                onWebglUnavailable={() => setWebglBroken(true)}
                onLowFpsDetected={() => setAutoLiteActive(true)}
              />
            </Suspense>
          )}

          {/* Tight Circular Body Hitbox ONLY (clicks outside this circle pass cleanly through!) */}
          <div
            role="button"
            tabIndex={0}
            aria-label={`Sparky 3D assistant (mood: ${mood}). Click for menu or drag to move.`}
            data-testid="sparky-hitbox"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleMenu();
              }
            }}
            style={{
              width: hitboxPx,
              height: hitboxPx,
              borderRadius: '9999px',
              touchAction: 'none',
            }}
            className="pointer-events-auto absolute cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
          />

          {/* Tiny state pill when listening/speaking/celebrating */}
          {callState === 'speaking' && (
            <span className="pointer-events-none absolute -bottom-1 rounded-full bg-orange-500 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white shadow">
              TALK
            </span>
          )}
          {mood === 'celebrating' && callState === 'idle' && (
            <span className="pointer-events-none absolute -top-1 right-1 text-amber-400">
              <Sparkles className="h-4 w-4" />
            </span>
          )}
          {mood === 'happy' && recentBadgeToast && (
            <Check className="pointer-events-none absolute bottom-1 right-1 h-4 w-4 text-teal-400" />
          )}
        </div>
      </div>
    </div>
  );
};
