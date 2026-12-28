import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getPartDefinition } from '@/parts/registry';
import {
  computeBreadboardSeatings,
  findBreadboardSnapPosition,
  formatBreadboardHoleLabel,
  formatBreadboardHoverLabel,
  getBreadboardBusHoles,
  isBreadboardPartId,
  normalizeLegacyBreadboardPinId,
} from '@/parts/definitions/breadboard';
import { PartInstance, PinDefinition, WireEndpoint, WireInstance } from '@/parts/types';
import { CircuitSnapshot, useCircuitStore, WIRE_COLORS } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { useUiStore } from '@/state/useUiStore';
import { buildCircuitNetlist, makePinKey } from '@/engine/netlist';
import { EMPTY_RUNTIME_STATE } from '@/engine/types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';
import { BACKDROP_THEMES } from '@/app/themes';
import { buildWirePath, getPinWorldPosition, GRID_SIZE, snapToGrid } from '@/utils/geometry';
import { computeTidyLayout } from '@/utils/tidyLayout';
import { getSemanticWireColor, routeAllWires } from '@/utils/wireRouter';
import {
  computeVisibleWorldBounds,
  cullVisibleWires,
  isPartInViewport,
} from '@/utils/viewportCulling';
import {
  MemoizedBreadboardGroup,
  MemoizedPartGroup,
  MemoizedWireGroup,
} from './MemoizedCanvasItems';

interface HoveredPinInfo {
  partInstanceId: string;
  pin: PinDefinition;
  worldX: number;
  worldY: number;
}

interface HoveredWireInfo {
  wireId: string;
  clientX: number;
  clientY: number;
}

function getBreadboardPinSubLabel(pinId: string): string {
  const term = /^([a-j])(\d+)$/.exec(pinId);
  if (term) {
    const half = term[1] <= 'e' ? 'a–e' : 'f–j';
    return `col ${term[2]} · ${half}`;
  }
  const rail = /^(tp|tn|bp|bn)(\d+)$/.exec(pinId);
  if (rail) {
    return `hole #${rail[2]}`;
  }
  return pinId;
}

interface WorldLayersProps {
  visibleBreadboardParts: PartInstance[];
  visibleRegularParts: PartInstance[];
  visibleWires: WireInstance[];
  breadboardSeatings: ReturnType<typeof computeBreadboardSeatings>;
  displayParts: PartInstance[];
  totalWireCount: number;
  partMap: Map<string, PartInstance>;
  pinPositions: Map<string, ReturnType<typeof getPinWorldPosition>>;
  wireRoutes: ReturnType<typeof routeAllWires>;
  activeNetInfo: ReturnType<typeof buildCircuitNetlist>;
  selectedPartIds: string[];
  selectedWireSet: Set<string>;
  highlightedPartSet: Set<string>;
  highlightedPinSet: Set<string>;
  highlightedWireSet: Set<string>;
  activeHighlightedNetId: string | null;
  partsInHighlightedNet: Set<string>;
  isRunning: boolean;
  isDarkTheme: boolean;
  isLiteEffective: boolean;
  hasTidyPreview: boolean;
  wireSettings: ReturnType<typeof useCircuitStore.getState>['wireSettings'];
  snapshotPartStates: Record<string, import('@/parts/types').PartRuntimeState> | undefined;
  snapshotWireMetrics: Record<string, { current: number; voltage: number; fromPinToPin: boolean }> | undefined;
  zoomPinLabels: boolean;
  zoomBoardLabels: boolean;
  hoveredPinPartId: string | null;
  hoveredPinId: string | null;
  draftFromPartId: string | null;
  draftFromPinId: string | null;
  hoveredBreadboardHoleKey: string | null;
  draftBreadboardHoleKey: string | null;
  hoveredWireId: string | null;
  seatedHoleKeys: Set<string>;
  connectedHighlightHoleKeys: Set<string>;
  seatedKeySig: string;
  connKeySig: string;
  diagPinKeyPrefix: string;
  onPartPointerDown: (e: React.PointerEvent<SVGGElement>, part: PartInstance) => void;
  onPinClick: (e: React.MouseEvent<SVGGElement>, endpoint: WireEndpoint) => void;
  onPinPointerDown: (e: React.PointerEvent<SVGGElement>, endpoint: WireEndpoint) => void;
  onPinHover: (partInstanceId: string, pin: PinDefinition | null) => void;
  onWireClick: (e: React.MouseEvent<SVGGElement>, wire: WireInstance) => void;
  onWireMouseMove: (e: React.MouseEvent<SVGGElement>, wire: WireInstance) => void;
  onWireMouseLeave: () => void;
  onWireHandlePointerDown: (e: React.PointerEvent<SVGCircleElement>, wire: WireInstance) => void;
}

const MemoizedWorldLayers = React.memo<WorldLayersProps>(({
  visibleBreadboardParts,
  visibleRegularParts,
  visibleWires,
  breadboardSeatings,
  displayParts,
  totalWireCount,
  partMap,
  pinPositions,
  wireRoutes,
  activeNetInfo,
  selectedPartIds,
  selectedWireSet,
  highlightedPartSet,
  highlightedPinSet,
  highlightedWireSet,
  activeHighlightedNetId,
  partsInHighlightedNet,
  isRunning,
  isDarkTheme,
  isLiteEffective,
  hasTidyPreview,
  wireSettings,
  snapshotPartStates,
  snapshotWireMetrics,
  zoomPinLabels,
  zoomBoardLabels,
  hoveredPinPartId,
  hoveredPinId,
  draftFromPartId,
  draftFromPinId,
  hoveredBreadboardHoleKey,
  draftBreadboardHoleKey,
  hoveredWireId,
  seatedHoleKeys,
  connectedHighlightHoleKeys,
  seatedKeySig,
  connKeySig,
  diagPinKeyPrefix,
  onPartPointerDown,
  onPinClick,
  onPinPointerDown,
  onPinHover,
  onWireClick,
  onWireMouseMove,
  onWireMouseLeave,
  onWireHandlePointerDown,
}) => (
  <>
    {/* LAYER 1: Breadboards (viewport culled & React.memo cached, always underneath parts & wires) */}
    <g>
      {visibleBreadboardParts.map((part) => {
        const def = getPartDefinition(part.partId);
        if (!def) return null;
        const isSelected = selectedPartIds.includes(part.instanceId);
        const isDiagPart = highlightedPartSet.has(part.instanceId);
        const runtime = snapshotPartStates?.[part.instanceId] ?? EMPTY_RUNTIME_STATE;

        return (
          <MemoizedBreadboardGroup
            key={part.instanceId}
            part={part}
            def={def}
            isSelected={isSelected}
            isDiagPart={isDiagPart}
            isRunning={isRunning}
            isDarkTheme={isDarkTheme}
            runtime={runtime}
            showHoverLabelZoom={zoomBoardLabels}
            hoveredKey={hoveredBreadboardHoleKey}
            draftKey={draftBreadboardHoleKey}
            seatedKeySig={seatedKeySig}
            connKeySig={connKeySig}
            diagKeySig={diagPinKeyPrefix}
            seatedHoleKeys={seatedHoleKeys}
            connectedHighlightHoleKeys={connectedHighlightHoleKeys}
            highlightedPinSet={highlightedPinSet}
            onPartPointerDown={onPartPointerDown}
          />
        );
      })}
    </g>

    {/* LAYER 2: Seated Component Legs bridging component pins directly into breadboard holes */}
    <g pointerEvents="none">
      {breadboardSeatings.map((seat) => (
        <g key={`${seat.partInstanceId}:${seat.pinId}:${seat.boardInstanceId}:${seat.holeId}`}>
          {(Math.abs(seat.pinWorldX - seat.holeWorldX) > 0.2 ||
            Math.abs(seat.pinWorldY - seat.holeWorldY) > 0.2) && (
            <>
              <line
                x1={seat.pinWorldX}
                y1={seat.pinWorldY}
                x2={seat.holeWorldX}
                y2={seat.holeWorldY}
                stroke="#0b0e14"
                strokeWidth={4.2}
                strokeLinecap="round"
              />
              <line
                x1={seat.pinWorldX}
                y1={seat.pinWorldY}
                x2={seat.holeWorldX}
                y2={seat.holeWorldY}
                stroke="#cbd5e1"
                strokeWidth={2}
                strokeLinecap="round"
              />
            </>
          )}
          <circle
            cx={seat.holeWorldX}
            cy={seat.holeWorldY}
            r={3.2}
            fill="#334155"
            stroke="#0b0e14"
            strokeWidth={1.2}
          />
          <circle cx={seat.holeWorldX} cy={seat.holeWorldY} r={1.5} fill="#f8fafc" />
        </g>
      ))}
    </g>

    {/* LAYER 3: Regular Components & Non-breadboard Pins (viewport culled & React.memo cached) */}
    <g>
      {visibleRegularParts.map((part) => {
        const def = getPartDefinition(part.partId);
        if (!def) return null;
        const isSelected = selectedPartIds.includes(part.instanceId);
        const isDiagPart = highlightedPartSet.has(part.instanceId);
        const dimmedByNet =
          Boolean(activeHighlightedNetId) && !partsInHighlightedNet.has(part.instanceId);
        const runtime = snapshotPartStates?.[part.instanceId] ?? EMPTY_RUNTIME_STATE;

        return (
          <MemoizedPartGroup
            key={part.instanceId}
            part={part}
            def={def}
            isSelected={isSelected}
            isDiagPart={isDiagPart}
            dimmedByNet={dimmedByNet}
            isRunning={isRunning}
            isDarkTheme={isDarkTheme}
            runtime={runtime}
            showPinLabelsByZoom={zoomPinLabels}
            hoveredPinId={hoveredPinPartId === part.instanceId ? hoveredPinId : null}
            draftPinId={draftFromPartId === part.instanceId ? draftFromPinId : null}
            diagPinIdsKey={diagPinKeyPrefix}
            highlightedPinSet={highlightedPinSet}
            onPartPointerDown={onPartPointerDown}
            onPinClick={onPinClick}
            onPinPointerDown={onPinPointerDown}
            onPinHover={onPinHover}
          />
        );
      })}
    </g>

    {/* LAYER 4: Wires + Plug Tips (viewport culled & memoized, ABOVE breadboards & parts) */}
    <g>
      {visibleWires.map((wire) => {
        const fromPart = partMap.get(wire.from.partInstanceId);
        const toPart = partMap.get(wire.to.partInstanceId);
        const fromPin = normalizeLegacyBreadboardPinId(fromPart?.partId ?? '', wire.from.pinId);
        const toPin = normalizeLegacyBreadboardPinId(toPart?.partId ?? '', wire.to.pinId);
        const fromPos = pinPositions.get(makePinKey(wire.from.partInstanceId, fromPin));
        const toPos = pinPositions.get(makePinKey(wire.to.partInstanceId, toPin));
        if (!fromPos || !toPos) return null;

        const fromIsBoard = fromPart ? isBreadboardPartId(fromPart.partId) : false;
        const toIsBoard = toPart ? isBreadboardPartId(toPart.partId) : false;
        const routed = wireRoutes.get(wire.id);
        const d =
          routed?.path ??
          buildWirePath(fromPos, toPos, {
            isBreadboardJumper: fromIsBoard || toIsBoard,
          });
        const wireNetId = activeNetInfo.pinKeyToNet[makePinKey(wire.from.partInstanceId, fromPin)];
        const inActiveNet = Boolean(activeHighlightedNetId && wireNetId === activeHighlightedNetId);
        const dimmedByNet = Boolean(activeHighlightedNetId && !inActiveNet);
        const isSelected = selectedWireSet.has(wire.id) || inActiveNet;
        const isHoveredW = hoveredWireId === wire.id;
        const isDiagTarget = highlightedWireSet.has(wire.id);
        const wMetrics = snapshotWireMetrics?.[wire.id];
        const currentAmps = wMetrics?.current ?? 0;
        const hasCurrent = isRunning && currentAmps > 0.0001 && !hasTidyPreview;
        const flowDur = Math.max(0.25, Math.min(1.6, 0.025 / Math.max(0.005, currentAmps))).toFixed(2);
        const effectiveColor = wireSettings.colorByMeaning
          ? getSemanticWireColor(wire, displayParts, activeNetInfo, getPartDefinition)
          : wire.color;
        const isClassic = wireSettings.style === 'classic';
        const strokeW = isClassic
          ? Math.max(4.4, wireSettings.thickness + 0.9)
          : wireSettings.thickness;

        return (
          <MemoizedWireGroup
            key={wire.id}
            wire={wire}
            pathD={d}
            midpoint={routed?.midpoint}
            fromPos={fromPos}
            toPos={toPos}
            fromIsBoard={fromIsBoard}
            toIsBoard={toIsBoard}
            effectiveColor={effectiveColor}
            strokeWidth={strokeW}
            isClassic={isClassic}
            isSelected={isSelected}
            isHovered={isHoveredW}
            isDiagTarget={isDiagTarget}
            dimmedByNet={dimmedByNet}
            hasCurrent={hasCurrent}
            allowGlow={!isLiteEffective && totalWireCount <= 48}
            showDots={wireSettings.showCurrentDots && !isLiteEffective && totalWireCount <= 75}
            flowDur={flowDur}
            fromPinToPin={Boolean(wMetrics?.fromPinToPin)}
            onClick={onWireClick}
            onMouseMove={onWireMouseMove}
            onMouseLeave={onWireMouseLeave}
            onHandlePointerDown={onWireHandlePointerDown}
          />
        );
      })}
    </g>

    {/* LAYER 5: Interactive Breadboard Hole Hit Targets (viewport culled & memoized) */}
    <g>
      {visibleBreadboardParts.map((part) => {
        const def = getPartDefinition(part.partId);
        if (!def) return null;
        const cx = def.width / 2;
        const cy = def.height / 2;
        return (
          <g
            key={`bb-hit-${part.instanceId}`}
            transform={`translate(${part.x}, ${part.y}) rotate(${part.rotation}, ${cx}, ${cy})`}
          >
            {def.pins.map((pin) => (
              <rect
                key={pin.id}
                x={pin.x - 4.9}
                y={pin.y - 4.9}
                width={9.8}
                height={9.8}
                rx={1.5}
                fill="transparent"
                className="cursor-crosshair"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onPinPointerDown(e, { partInstanceId: part.instanceId, pinId: pin.id });
                }}
                onClick={(e) => onPinClick(e, { partInstanceId: part.instanceId, pinId: pin.id })}
                onMouseEnter={() => onPinHover(part.instanceId, pin)}
                onMouseLeave={() => onPinHover(part.instanceId, null)}
              />
            ))}
          </g>
        );
      })}
    </g>

    {/* LAYER 6: Live Reading Pills (viewport culled & memoized) */}
    <g pointerEvents="none">
      {isRunning &&
        [...visibleBreadboardParts, ...visibleRegularParts].map((part) => {
          const def = getPartDefinition(part.partId);
          if (!def) return null;
          const runtime = snapshotPartStates?.[part.instanceId] ?? EMPTY_RUNTIME_STATE;
          const liveReading = def.getLiveReading?.(runtime, part.props);
          if (!liveReading) return null;

          return (
            <g
              key={`read-${part.instanceId}`}
              transform={`translate(${part.x + def.width / 2}, ${
                part.y +
                def.height / 2 +
                (part.rotation === 90 || part.rotation === 270
                  ? def.width / 2
                  : def.height / 2) +
                20
              })`}
            >
              <rect
                x={-(liveReading.label.length * 3.4 + 10)}
                y={-9}
                width={liveReading.label.length * 6.8 + 20}
                height={18}
                rx={9}
                fill={
                  liveReading.status === 'danger'
                    ? 'rgba(239, 68, 68, 0.92)'
                    : liveReading.status === 'warning'
                    ? 'rgba(245, 158, 11, 0.92)'
                    : isDarkTheme
                    ? 'rgba(15, 23, 42, 0.85)'
                    : 'rgba(255, 255, 255, 0.88)'
                }
                stroke={
                  liveReading.status === 'danger'
                    ? '#fca5a5'
                    : liveReading.status === 'warning'
                    ? '#fde68a'
                    : 'rgba(255,122,61,0.45)'
                }
                strokeWidth={1}
              />
              <text
                x={0}
                y={3}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="600"
                fontFamily="JetBrains Mono, monospace"
                fill={
                  liveReading.status === 'danger' || liveReading.status === 'warning'
                    ? '#ffffff'
                    : isDarkTheme
                    ? '#f8fafc'
                    : '#1e293b'
                }
              >
                {liveReading.label}
              </text>
            </g>
          );
        })}
    </g>
  </>
));

export const CircuitCanvas: React.FC = () => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const parts = useCircuitStore((s) => s.parts);
  const wires = useCircuitStore((s) => s.wires);
  const viewport = useCircuitStore((s) => s.viewport);
  const activeTool = useCircuitStore((s) => s.activeTool);
  const wireColor = useCircuitStore((s) => s.wireColor);
  const wireSettings = useCircuitStore((s) => s.wireSettings);
  const gridSnap = useCircuitStore((s) => s.gridSnap);
  const selectedPartIds = useCircuitStore((s) => s.selectedPartIds);
  const selectedWireId = useCircuitStore((s) => s.selectedWireId);
  const selectedWireIds = useCircuitStore((s) => s.selectedWireIds);
  const isRunning = useCircuitStore((s) => s.isRunning);
  const backdrop = useCircuitStore((s) => s.backdrop);

  const snapshot = useSimulationStore((s) => s.snapshot);
  const diagnostics = useSimulationStore((s) => s.diagnostics);
  const highlightedDiagnosticId = useSimulationStore((s) => s.highlightedDiagnosticId);
  const mentorHighlight = useSimulationStore((s) => s.mentorHighlight);
  const showBreadboardConnections = useUiStore((s) => s.showBreadboardConnections);
  const toggleShowBreadboardConnections = useUiStore((s) => s.toggleShowBreadboardConnections);
  const isInspectorOpen = useUiStore((s) => s.isInspectorOpen);
  const tidyPreview = useUiStore((s) => s.tidyPreview);
  const setTidyPreview = useUiStore((s) => s.setTidyPreview);
  const lastTidyAppliedAt = useUiStore((s) => s.lastTidyAppliedAt);
  const setLastTidyAppliedAt = useUiStore((s) => s.setLastTidyAppliedAt);
  const liteMode = useUiStore((s) => s.liteMode);
  const autoLiteActive = useUiStore((s) => s.autoLiteActive);
  const probeMode = useUiStore((s) => s.probeMode);
  const multimeterPosProbe = useUiStore((s) => s.multimeterPosProbe);
  const multimeterComProbe = useUiStore((s) => s.multimeterComProbe);
  const scopeCh1Probe = useUiStore((s) => s.scopeCh1Probe);
  const scopeCh2Probe = useUiStore((s) => s.scopeCh2Probe);
  const assignProbeEndpoint = useUiStore((s) => s.assignProbeEndpoint);
  const isLiteEffective = liteMode === 'on' || (liteMode === 'auto' && autoLiteActive);

  const [canvasSize, setCanvasSize] = useState({ width: 1280, height: 800 });
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setCanvasSize({ width: Math.round(r.width), height: Math.round(r.height) });
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const setViewport = useCircuitStore((s) => s.setViewport);
  const selectPart = useCircuitStore((s) => s.selectPart);
  const selectWire = useCircuitStore((s) => s.selectWire);
  const clearSelection = useCircuitStore((s) => s.clearSelection);
  const addPart = useCircuitStore((s) => s.addPart);
  const moveParts = useCircuitStore((s) => s.moveParts);
  const commitSnapshot = useCircuitStore((s) => s.commitSnapshot);
  const updatePartProps = useCircuitStore((s) => s.updatePartProps);
  const addWire = useCircuitStore((s) => s.addWire);
  const setWiresColor = useCircuitStore((s) => s.setWiresColor);
  const setWireRouteOffset = useCircuitStore((s) => s.setWireRouteOffset);
  const setMarqueeSelection = useCircuitStore((s) => s.setMarqueeSelection);
  const deleteSelected = useCircuitStore((s) => s.deleteSelected);
  const applyTidySnapshot = useCircuitStore((s) => s.applyTidySnapshot);
  const undo = useCircuitStore((s) => s.undo);

  const isDarkTheme = BACKDROP_THEMES[backdrop].isDark;

  const [hoveredPin, setHoveredPin] = useState<HoveredPinInfo | null>(null);
  const [hoveredWire, setHoveredWire] = useState<HoveredWireInfo | null>(null);
  const [selectedHole, setSelectedHole] = useState<WireEndpoint | null>(null);
  const [draftFrom, setDraftFrom] = useState<WireEndpoint | null>(null);
  const [draftCursor, setDraftCursor] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [marqueeBox, setMarqueeBox] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);

  const pinDragRef = useRef<{
    endpoint: WireEndpoint;
    startClientX: number;
    startClientY: number;
    started: boolean;
  } | null>(null);
  const suppressNextPinClickRef = useRef(false);

  const wireDragRef = useRef<{
    wireId: string;
    origOffset: number;
    startWorldX: number;
    startWorldY: number;
    nx: number;
    ny: number;
    moved: boolean;
    snapshot: CircuitSnapshot;
  } | null>(null);

  const marqueeRef = useRef<{ startX: number; startY: number } | null>(null);

  useEffect(() => {
    if (!draftFrom && !tidyPreview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (draftFrom) setDraftFrom(null);
        else if (tidyPreview) setTidyPreview(null);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [draftFrom, tidyPreview, setTidyPreview]);

  const displayParts = tidyPreview?.nextParts ?? parts;
  const displayWires = tidyPreview?.nextWires ?? wires;

  const partMap = useMemo(
    () => new Map(displayParts.map((p) => [p.instanceId, p])),
    [displayParts]
  );

  const selectedWireSet = useMemo(() => {
    const s = new Set(selectedWireIds);
    if (selectedWireId) s.add(selectedWireId);
    return s;
  }, [selectedWireId, selectedWireIds]);

  const highlightedDiag = useMemo(
    () => diagnostics.find((d) => d.id === highlightedDiagnosticId) ?? null,
    [diagnostics, highlightedDiagnosticId]
  );

  const highlightedPartSet = useMemo(
    () =>
      new Set([
        ...(highlightedDiag?.partInstanceIds ?? []),
        ...(mentorHighlight?.partInstanceIds ?? []),
      ]),
    [highlightedDiag, mentorHighlight]
  );
  const highlightedPinSet = useMemo(
    () =>
      new Set([
        ...(highlightedDiag?.pinRefs ?? []).map((p) => `${p.partInstanceId}:${p.pinId}`),
        ...(mentorHighlight?.pinRefs ?? []).map((p) => `${p.partInstanceId}:${p.pinId}`),
      ]),
    [highlightedDiag, mentorHighlight]
  );
  const highlightedWireSet = useMemo(
    () =>
      new Set([
        ...(highlightedDiag?.wireIds ?? []),
        ...(mentorHighlight?.wireIds ?? []),
      ]),
    [highlightedDiag, mentorHighlight]
  );

  const panRef = useRef<{
    active: boolean;
    startClientX: number;
    startClientY: number;
    startVpX: number;
    startVpY: number;
  } | null>(null);

  const dragPartRef = useRef<{
    primaryId: string;
    primaryOrigX: number;
    primaryOrigY: number;
    targets: Array<{ instanceId: string; origX: number; origY: number }>;
    startWorldX: number;
    startWorldY: number;
    moved: boolean;
    snapshot: CircuitSnapshot;
  } | null>(null);

  const screenToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - viewport.x) / viewport.zoom,
        y: (clientY - rect.top - viewport.y) / viewport.zoom,
      };
    },
    [viewport]
  );

  const pinPositions = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getPinWorldPosition>>();
    for (const part of displayParts) {
      const def = getPartDefinition(part.partId);
      if (!def) continue;
      for (const pin of def.pins) {
        map.set(makePinKey(part.instanceId, pin.id), getPinWorldPosition(part, def, pin));
      }
    }
    return map;
  }, [displayParts]);

  const breadboardSeatings = useMemo(
    () => computeBreadboardSeatings(displayParts, getPartDefinition),
    [displayParts]
  );

  const seatedHoleKeys = useMemo(
    () => new Set(breadboardSeatings.map((s) => makePinKey(s.boardInstanceId, s.holeId))),
    [breadboardSeatings]
  );

  const activeNetInfo = useMemo(
    () =>
      tidyPreview
        ? buildCircuitNetlist(displayParts, displayWires)
        : snapshot?.netInfo ?? buildCircuitNetlist(displayParts, displayWires),
    [tidyPreview, snapshot?.netInfo, displayParts, displayWires]
  );

  const wireRoutes = useMemo(
    () =>
      routeAllWires({
        wires: displayWires,
        parts: displayParts,
        pinPositions,
        style: wireSettings.style,
        getDef: getPartDefinition,
      }),
    [displayWires, displayParts, pinPositions, wireSettings.style]
  );

  // Highlight Net: when clicking a wire, light up every wire & part pin on that connected net
  const activeHighlightedNetId = useMemo(() => {
    if (!wireSettings.highlightNetOnClick) return null;
    if (selectedPartIds.length > 0) return null;
    const targetWireId =
      selectedWireId ?? (selectedWireIds.length === 1 ? selectedWireIds[0] : null);
    if (!targetWireId) return null;
    const targetWire = displayWires.find((w) => w.id === targetWireId);
    if (!targetWire) return null;
    const p = partMap.get(targetWire.from.partInstanceId);
    const normPin = normalizeLegacyBreadboardPinId(p?.partId ?? '', targetWire.from.pinId);
    return activeNetInfo.pinKeyToNet[makePinKey(targetWire.from.partInstanceId, normPin)] ?? null;
  }, [
    wireSettings.highlightNetOnClick,
    selectedPartIds.length,
    selectedWireId,
    selectedWireIds,
    displayWires,
    partMap,
    activeNetInfo,
  ]);

  const partsInHighlightedNet = useMemo(() => {
    const set = new Set<string>();
    if (!activeHighlightedNetId) return set;
    for (const ep of activeNetInfo.netToEndpoints[activeHighlightedNetId] ?? []) {
      set.add(ep.partInstanceId);
    }
    return set;
  }, [activeHighlightedNetId, activeNetInfo]);

  const formatReadableEndpoint = useCallback(
    (ep: WireEndpoint): string => {
      const part = partMap.get(ep.partInstanceId);
      if (!part) return ep.pinId;
      if (isBreadboardPartId(part.partId)) {
        return formatBreadboardHoleLabel(part, ep.pinId, true);
      }
      const def = getPartDefinition(part.partId);
      const pin = def?.pins.find((p) => p.id === ep.pinId);
      return `${def?.name ?? part.partId} · ${pin?.shortLabel ?? pin?.id ?? ep.pinId}`;
    },
    [partMap]
  );

  // Highlight ONLY the single hovered hole in yellow by default.
  // Electrically connected sibling holes glow softly ONLY when "Show connections" is toggled ON.
  const {
    hoveredBreadboardHoleKey,
    draftBreadboardHoleKey,
    connectedHighlightHoleKeys,
  } = useMemo(() => {
    let hoverKey: string | null = null;
    if (hoveredPin) {
      const p = partMap.get(hoveredPin.partInstanceId);
      if (p && isBreadboardPartId(p.partId)) {
        hoverKey = makePinKey(hoveredPin.partInstanceId, hoveredPin.pin.id);
      }
    }

    let draftKey: string | null = null;
    if (draftFrom) {
      const p = partMap.get(draftFrom.partInstanceId);
      if (p && isBreadboardPartId(p.partId)) {
        draftKey = makePinKey(draftFrom.partInstanceId, draftFrom.pinId);
      }
    }

    const holeKeys = new Set<string>();
    if (!showBreadboardConnections) {
      return {
        hoveredBreadboardHoleKey: hoverKey,
        draftBreadboardHoleKey: draftKey,
        connectedHighlightHoleKeys: holeKeys,
      };
    }

    const seedKeys: string[] = [];
    if (hoveredPin) {
      seedKeys.push(makePinKey(hoveredPin.partInstanceId, hoveredPin.pin.id));
    }
    if (draftFrom) {
      seedKeys.push(makePinKey(draftFrom.partInstanceId, draftFrom.pinId));
    }
    if (selectedHole) {
      seedKeys.push(makePinKey(selectedHole.partInstanceId, selectedHole.pinId));
    }

    const inspectWireIds = new Set<string>(selectedWireSet);
    if (hoveredWire) inspectWireIds.add(hoveredWire.wireId);
    for (const wid of inspectWireIds) {
      const w = wires.find((item) => item.id === wid);
      if (!w) continue;
      const fromPart = partMap.get(w.from.partInstanceId);
      const toPart = partMap.get(w.to.partInstanceId);
      seedKeys.push(
        makePinKey(
          w.from.partInstanceId,
          normalizeLegacyBreadboardPinId(fromPart?.partId ?? '', w.from.pinId)
        ),
        makePinKey(
          w.to.partInstanceId,
          normalizeLegacyBreadboardPinId(toPart?.partId ?? '', w.to.pinId)
        )
      );
    }

    for (const seed of seedKeys) {
      const [pid, pinId] = seed.split(':');
      const seedPart = partMap.get(pid);
      const netId = activeNetInfo.pinKeyToNet[seed];
      if (netId) {
        for (const ep of activeNetInfo.netToEndpoints[netId] ?? []) {
          const epPart = partMap.get(ep.partInstanceId);
          if (epPart && isBreadboardPartId(epPart.partId)) {
            holeKeys.add(makePinKey(ep.partInstanceId, ep.pinId));
          }
        }
      }
      if (seedPart && isBreadboardPartId(seedPart.partId)) {
        for (const hid of getBreadboardBusHoles(seedPart, pinId)) {
          holeKeys.add(makePinKey(seedPart.instanceId, hid));
        }
      }
    }

    return {
      hoveredBreadboardHoleKey: hoverKey,
      draftBreadboardHoleKey: draftKey,
      connectedHighlightHoleKeys: holeKeys,
    };
  }, [
    showBreadboardConnections,
    hoveredPin,
    draftFrom,
    selectedHole,
    hoveredWire,
    selectedWireSet,
    wires,
    partMap,
    activeNetInfo,
  ]);

  const vpRafRef = useRef<number | null>(null);
  const pendingVpRef = useRef<{ x: number; y: number; zoom?: number } | null>(null);
  const pendingWheelRef = useRef<{ factor: number; pointerX: number; pointerY: number } | null>(null);

  const flushViewportUpdates = useCallback(() => {
    vpRafRef.current = null;
    const wheel = pendingWheelRef.current;
    pendingWheelRef.current = null;
    const abs = pendingVpRef.current;
    pendingVpRef.current = null;

    if (wheel) {
      setViewport((prev) => {
        const nextZoom = Math.min(2.6, Math.max(0.35, prev.zoom * wheel.factor));
        const scale = nextZoom / prev.zoom;
        return {
          zoom: nextZoom,
          x: wheel.pointerX - (wheel.pointerX - prev.x) * scale,
          y: wheel.pointerY - (wheel.pointerY - prev.y) * scale,
        };
      });
    } else if (abs) {
      setViewport(abs);
    }
  }, [setViewport]);

  useEffect(() => {
    return () => {
      if (vpRafRef.current !== null) {
        cancelAnimationFrame(vpRafRef.current);
      }
    };
  }, []);

  const handleWheel = useCallback(
    (e: WheelEvent) => {
      e.preventDefault();
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return;
      const pointerX = e.clientX - rect.left;
      const pointerY = e.clientY - rect.top;
      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.91;
      const cur = pendingWheelRef.current;
      pendingWheelRef.current = {
        factor: (cur?.factor ?? 1) * zoomFactor,
        pointerX,
        pointerY,
      };
      if (vpRafRef.current === null && typeof requestAnimationFrame !== 'undefined') {
        vpRafRef.current = requestAnimationFrame(flushViewportUpdates);
      }
    },
    [flushViewportUpdates]
  );

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    svg.addEventListener('wheel', handleWheel, { passive: false });
    return () => svg.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button === 0 && e.target === svgRef.current && e.shiftKey) {
      const world = screenToWorld(e.clientX, e.clientY);
      marqueeRef.current = { startX: world.x, startY: world.y };
      setMarqueeBox({ x1: world.x, y1: world.y, x2: world.x, y2: world.y });
      svgRef.current?.setPointerCapture(e.pointerId);
      return;
    }

    if (e.button === 1 || (e.button === 0 && e.target === svgRef.current)) {
      if (draftFrom) {
        setDraftFrom(null);
        return;
      }
      setSelectedHole(null);
      clearSelection();
      panRef.current = {
        active: true,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startVpX: viewport.x,
        startVpY: viewport.y,
      };
      svgRef.current?.setPointerCapture(e.pointerId);
    }
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const world = screenToWorld(e.clientX, e.clientY);

    if (pinDragRef.current) {
      const pd = pinDragRef.current;
      if (!pd.started && Math.hypot(e.clientX - pd.startClientX, e.clientY - pd.startClientY) > 6) {
        pd.started = true;
        setDraftFrom(pd.endpoint);
      }
      if (pd.started) {
        setDraftCursor(world);
        return;
      }
    }

    if (wireDragRef.current) {
      const wd = wireDragRef.current;
      const dx = world.x - wd.startWorldX;
      const dy = world.y - wd.startWorldY;
      if (Math.hypot(dx, dy) > 2) wd.moved = true;
      if (wd.moved) {
        const proj = dx * wd.nx + dy * wd.ny;
        const snapped = Math.round((wd.origOffset + proj) / 5) * 5;
        setWireRouteOffset(wd.wireId, snapped, false);
      }
      return;
    }

    if (marqueeRef.current) {
      setMarqueeBox({
        x1: marqueeRef.current.startX,
        y1: marqueeRef.current.startY,
        x2: world.x,
        y2: world.y,
      });
      return;
    }

    if (draftFrom) {
      setDraftCursor(world);
    }

    if (panRef.current?.active) {
      const dx = e.clientX - panRef.current.startClientX;
      const dy = e.clientY - panRef.current.startClientY;
      pendingVpRef.current = {
        x: panRef.current.startVpX + dx,
        y: panRef.current.startVpY + dy,
      };
      if (vpRafRef.current === null && typeof requestAnimationFrame !== 'undefined') {
        vpRafRef.current = requestAnimationFrame(flushViewportUpdates);
      }
      return;
    }

    if (dragPartRef.current) {
      const drag = dragPartRef.current;
      const dx = world.x - drag.startWorldX;
      const dy = world.y - drag.startWorldY;
      if (Math.hypot(dx, dy) > 2.5) {
        drag.moved = true;
      }
      if (drag.moved) {
        if (drag.targets.length === 1) {
          const single = drag.targets[0];
          const p = partMap.get(single.instanceId);
          const def = p ? getPartDefinition(p.partId) : undefined;
          const candidateX = single.origX + dx;
          const candidateY = single.origY + dy;
          const snapPos =
            p && def
              ? findBreadboardSnapPosition(
                  p,
                  candidateX,
                  candidateY,
                  def,
                  parts,
                  getPartDefinition
                )
              : null;
          if (snapPos) {
            moveParts([{ instanceId: single.instanceId, x: snapPos.x, y: snapPos.y }], false, true);
          } else {
            moveParts([{ instanceId: single.instanceId, x: candidateX, y: candidateY }], false, false);
          }
        } else {
          // Move multi-selection rigidly together keeping relative offsets
          const appliedDx = snapToGrid(drag.primaryOrigX + dx, gridSnap) - drag.primaryOrigX;
          const appliedDy = snapToGrid(drag.primaryOrigY + dy, gridSnap) - drag.primaryOrigY;
          moveParts(
            drag.targets.map((t) => ({
              instanceId: t.instanceId,
              x: t.origX + appliedDx,
              y: t.origY + appliedDy,
            })),
            false,
            true
          );
        }
      }
    }
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (pinDragRef.current) {
      const pd = pinDragRef.current;
      pinDragRef.current = null;
      if (pd.started) {
        suppressNextPinClickRef.current = true;
        const world = screenToWorld(e.clientX, e.clientY);
        let target: WireEndpoint | null =
          hoveredPin &&
          (hoveredPin.partInstanceId !== pd.endpoint.partInstanceId ||
            hoveredPin.pin.id !== pd.endpoint.pinId)
            ? { partInstanceId: hoveredPin.partInstanceId, pinId: hoveredPin.pin.id }
            : null;

        if (!target) {
          let bestDist = 18;
          for (const part of displayParts) {
            const def = getPartDefinition(part.partId);
            if (!def) continue;
            for (const pin of def.pins) {
              if (part.instanceId === pd.endpoint.partInstanceId && pin.id === pd.endpoint.pinId) {
                continue;
              }
              const pos = pinPositions.get(makePinKey(part.instanceId, pin.id));
              if (!pos) continue;
              const d = Math.hypot(pos.x - world.x, pos.y - world.y);
              if (d < bestDist) {
                bestDist = d;
                target = { partInstanceId: part.instanceId, pinId: pin.id };
              }
            }
          }
        }
        if (target) {
          addWire(pd.endpoint, target);
        }
        setDraftFrom(null);
      }
      return;
    }

    if (wireDragRef.current) {
      const wd = wireDragRef.current;
      wireDragRef.current = null;
      if (wd.moved) {
        commitSnapshot(wd.snapshot);
      }
      return;
    }

    if (marqueeRef.current) {
      const world = screenToWorld(e.clientX, e.clientY);
      const minX = Math.min(marqueeRef.current.startX, world.x);
      const maxX = Math.max(marqueeRef.current.startX, world.x);
      const minY = Math.min(marqueeRef.current.startY, world.y);
      const maxY = Math.max(marqueeRef.current.startY, world.y);
      marqueeRef.current = null;
      setMarqueeBox(null);
      if (svgRef.current?.hasPointerCapture(e.pointerId)) {
        svgRef.current.releasePointerCapture(e.pointerId);
      }
      if (maxX - minX > 4 || maxY - minY > 4) {
        const hitParts = displayParts
          .filter((p) => {
            const def = getPartDefinition(p.partId);
            const cx = p.x + (def?.width ?? 60) / 2;
            const cy = p.y + (def?.height ?? 40) / 2;
            return cx >= minX && cx <= maxX && cy >= minY && cy <= maxY;
          })
          .map((p) => p.instanceId);
        const hitWires = displayWires
          .filter((w) => {
            const mid = wireRoutes.get(w.id)?.midpoint;
            if (!mid) return false;
            return mid.x >= minX && mid.x <= maxX && mid.y >= minY && mid.y <= maxY;
          })
          .map((w) => w.id);
        setMarqueeSelection(hitParts, hitWires, true);
      }
      return;
    }

    if (panRef.current?.active) {
      panRef.current = null;
      if (svgRef.current?.hasPointerCapture(e.pointerId)) {
        svgRef.current.releasePointerCapture(e.pointerId);
      }
    }
    if (dragPartRef.current) {
      const dragInfo = dragPartRef.current;
      dragPartRef.current = null;
      if (dragInfo.moved) {
        commitSnapshot(dragInfo.snapshot);
      } else {
        const part = parts.find((p) => p.instanceId === dragInfo.primaryId);
        const def = part ? getPartDefinition(part.partId) : undefined;
        if (part && def?.onCanvasInteract) {
          const patch = def.onCanvasInteract(part, { type: 'toggle' });
          if (patch) {
            updatePartProps(part.instanceId, patch, true);
          }
        }
      }
    }
  };

  const handlePartPointerDown = (e: React.PointerEvent<SVGGElement>, part: PartInstance) => {
    e.stopPropagation();
    if (activeTool === 'wire' || draftFrom || tidyPreview) return;
    setSelectedHole(null);

    const alreadySelected = selectedPartIds.includes(part.instanceId);
    if (e.shiftKey) {
      selectPart(part.instanceId, true);
    } else if (!alreadySelected) {
      selectPart(part.instanceId, false);
    }

    const state = useCircuitStore.getState();
    const activeIds =
      state.selectedPartIds.includes(part.instanceId) && state.selectedPartIds.length > 0
        ? state.selectedPartIds
        : [part.instanceId];

    const targets = activeIds
      .map((id) => state.parts.find((p) => p.instanceId === id))
      .filter((p): p is PartInstance => Boolean(p))
      .map((p) => ({ instanceId: p.instanceId, origX: p.x, origY: p.y }));

    const world = screenToWorld(e.clientX, e.clientY);
    dragPartRef.current = {
      primaryId: part.instanceId,
      primaryOrigX: part.x,
      primaryOrigY: part.y,
      targets,
      startWorldX: world.x,
      startWorldY: world.y,
      moved: false,
      snapshot: {
        parts: state.parts.map((p) => ({ ...p, props: { ...p.props } })),
        wires: state.wires.map((w) => ({ ...w, from: { ...w.from }, to: { ...w.to } })),
      },
    };
  };

  const handlePinClick = (e: React.MouseEvent<SVGGElement>, endpoint: WireEndpoint) => {
    e.stopPropagation();
    if (probeMode !== 'none') {
      assignProbeEndpoint(endpoint);
      return;
    }
    if (suppressNextPinClickRef.current) {
      suppressNextPinClickRef.current = false;
      return;
    }
    const clickedPart = partMap.get(endpoint.partInstanceId);
    if (clickedPart && isBreadboardPartId(clickedPart.partId)) {
      setSelectedHole(endpoint);
    } else {
      setSelectedHole(null);
    }

    if (!draftFrom) {
      const pos = pinPositions.get(makePinKey(endpoint.partInstanceId, endpoint.pinId));
      setDraftFrom(endpoint);
      if (pos) setDraftCursor({ x: pos.x, y: pos.y });
    } else {
      addWire(draftFrom, endpoint);
      setDraftFrom(null);
    }
  };

  const handlePinPointerDownStable = useCallback(
    (e: React.PointerEvent<SVGGElement>, endpoint: WireEndpoint) => {
      if (e.button !== 0 || tidyPreview || draftFrom || probeMode !== 'none') return;
      pinDragRef.current = {
        endpoint,
        startClientX: e.clientX,
        startClientY: e.clientY,
        started: false,
      };
    },
    [tidyPreview, draftFrom, probeMode]
  );

  const handleWireHandlePointerDownStable = useCallback(
    (e: React.PointerEvent<SVGCircleElement>, wire: WireInstance) => {
      if (e.button !== 0 || tidyPreview) return;
      const state = useCircuitStore.getState();
      const fromPart = partMap.get(wire.from.partInstanceId);
      const toPart = partMap.get(wire.to.partInstanceId);
      const fromPin = normalizeLegacyBreadboardPinId(fromPart?.partId ?? '', wire.from.pinId);
      const toPin = normalizeLegacyBreadboardPinId(toPart?.partId ?? '', wire.to.pinId);
      const fromPos = pinPositions.get(makePinKey(wire.from.partInstanceId, fromPin));
      const toPos = pinPositions.get(makePinKey(wire.to.partInstanceId, toPin));
      const dx = (toPos?.x ?? 1) - (fromPos?.x ?? 0);
      const dy = (toPos?.y ?? 0) - (fromPos?.y ?? 0);
      const len = Math.max(1, Math.hypot(dx, dy));
      const world = screenToWorld(e.clientX, e.clientY);
      wireDragRef.current = {
        wireId: wire.id,
        origOffset: wire.routeOffset ?? 0,
        startWorldX: world.x,
        startWorldY: world.y,
        nx: -dy / len,
        ny: dx / len,
        moved: false,
        snapshot: {
          parts: state.parts.map((p) => ({ ...p, props: { ...p.props } })),
          wires: state.wires.map((w) => ({ ...w, from: { ...w.from }, to: { ...w.to } })),
        },
      };
    },
    [tidyPreview, partMap, pinPositions, screenToWorld]
  );

  const handleFixWiringNow = useCallback(() => {
    const state = useCircuitStore.getState();
    const plan = computeTidyLayout({
      parts: state.parts,
      wires: state.wires,
      selectedPartIds: [],
      selectedWireIds: [],
      getDef: getPartDefinition,
      gridSnap: state.gridSnap,
    });
    if (plan.movedPartsCount === 0 && plan.routedWiresCount === 0) return;
    applyTidySnapshot(plan.nextParts, plan.nextWires);
    setLastTidyAppliedAt(Date.now());
  }, [applyTidySnapshot, setLastTidyAppliedAt]);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const partId = e.dataTransfer.getData('application/circuitforge-part');
    if (!partId) return;
    useUiStore.getState().setShelfOpen(false);
    const world = screenToWorld(e.clientX, e.clientY);
    const id = addPart(partId, world.x, world.y);
    if (id) {
      const state = useCircuitStore.getState();
      const placed = state.parts.find((p) => p.instanceId === id);
      const def = placed ? getPartDefinition(placed.partId) : undefined;
      if (placed && def) {
        const snapPos = findBreadboardSnapPosition(
          placed,
          placed.x,
          placed.y,
          def,
          state.parts,
          getPartDefinition
        );
        if (snapPos) {
          moveParts([{ instanceId: placed.instanceId, x: snapPos.x, y: snapPos.y }], false, true);
        }
      }
    }
  };

  const draftFromPos = draftFrom
    ? pinPositions.get(makePinKey(draftFrom.partInstanceId, draftFrom.pinId))
    : undefined;

  const draftTargetPos =
    hoveredPin &&
    draftFrom &&
    (hoveredPin.partInstanceId !== draftFrom.partInstanceId ||
      hoveredPin.pin.id !== draftFrom.pinId)
      ? pinPositions.get(makePinKey(hoveredPin.partInstanceId, hoveredPin.pin.id))
      : undefined;

  const breadboardParts = useMemo(
    () => displayParts.filter((p) => isBreadboardPartId(p.partId)),
    [displayParts]
  );
  const regularParts = useMemo(
    () => displayParts.filter((p) => !isBreadboardPartId(p.partId)),
    [displayParts]
  );

  const qVpX = Math.round(viewport.x / 96);
  const qVpY = Math.round(viewport.y / 96);
  const qVpZ = Math.round(viewport.zoom * 6);
  const visibleBounds = useMemo(
    () =>
      computeVisibleWorldBounds(
        { x: qVpX * 96, y: qVpY * 96, zoom: Math.max(0.35, qVpZ / 6) },
        canvasSize.width,
        canvasSize.height,
        340
      ),
    [qVpX, qVpY, qVpZ, canvasSize]
  );

  const visibleBreadboardParts = useMemo(
    () =>
      breadboardParts.filter((part) => {
        const def = getPartDefinition(part.partId);
        return def ? isPartInViewport(part, def, visibleBounds) : false;
      }),
    [breadboardParts, visibleBounds]
  );

  const visibleRegularParts = useMemo(
    () =>
      regularParts.filter((part) => {
        const def = getPartDefinition(part.partId);
        return def ? isPartInViewport(part, def, visibleBounds) : false;
      }),
    [regularParts, visibleBounds]
  );

  const visibleWires = useMemo(
    () =>
      cullVisibleWires(displayWires, pinPositions, visibleBounds, (partInstanceId, pinId) =>
        normalizeLegacyBreadboardPinId(partMap.get(partInstanceId)?.partId ?? '', pinId)
      ),
    [displayWires, pinPositions, visibleBounds, partMap]
  );

  const handlePartPointerDownStable = useCallback(handlePartPointerDown, [
    activeTool,
    draftFrom,
    tidyPreview,
    selectedPartIds,
    screenToWorld,
    selectPart,
    setSelectedHole,
  ]);

  const handlePinClickStable = useCallback(handlePinClick, [
    partMap,
    draftFrom,
    pinPositions,
    addWire,
    setSelectedHole,
    probeMode,
    assignProbeEndpoint,
  ]);

  const handlePinHoverStable = useCallback(
    (partInstanceId: string, pin: PinDefinition | null) => {
      if (!pin) {
        setHoveredPin(null);
        return;
      }
      const worldPos = pinPositions.get(`${partInstanceId}:${pin.id}`);
      if (worldPos) {
        setHoveredPin({
          partInstanceId,
          pin,
          worldX: worldPos.x,
          worldY: worldPos.y,
        });
      }
    },
    [pinPositions]
  );

  const handleWireClickStable = useCallback(
    (e: React.MouseEvent<SVGGElement>, wire: (typeof displayWires)[number]) => {
      e.stopPropagation();
      setSelectedHole(null);
      selectWire(wire.id, e.shiftKey);
    },
    [selectWire]
  );

  const handleWireMouseMoveStable = useCallback(
    (e: React.MouseEvent<SVGGElement>, wire: (typeof displayWires)[number]) => {
      setHoveredWire({ wireId: wire.id, clientX: e.clientX, clientY: e.clientY });
    },
    []
  );

  const handleWireMouseLeaveStable = useCallback(() => {
    setHoveredWire(null);
  }, []);

  const diagPinKeyPrefix = useMemo(() => Array.from(highlightedPinSet).sort().join(','), [highlightedPinSet]);
  const seatedKeySig = useMemo(() => Array.from(seatedHoleKeys).sort().join(','), [seatedHoleKeys]);
  const connKeySig = useMemo(
    () => Array.from(connectedHighlightHoleKeys).sort().join(','),
    [connectedHighlightHoleKeys]
  );

  const hoveredWireObj = hoveredWire
    ? displayWires.find((w) => w.id === hoveredWire.wireId)
    : undefined;
  const hoveredWireMetrics = hoveredWire ? snapshot?.wireMetrics[hoveredWire.wireId] : undefined;
  const containerRect = containerRef.current?.getBoundingClientRect();

  const hoveredPart = hoveredPin ? partMap.get(hoveredPin.partInstanceId) : undefined;
  const hoveredIsBreadboard = hoveredPart ? isBreadboardPartId(hoveredPart.partId) : false;

  return (
    <div
      ref={containerRef}
      className="glass-canvas-surface relative h-full w-full overflow-hidden"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('application/circuitforge-part')) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
        }
      }}
      onDrop={handleDrop}
    >
      <svg
        ref={svgRef}
        aria-label="CircuitForge Schematic Canvas"
        className={`h-full w-full touch-none select-none ${
          activeTool === 'wire' || draftFrom
            ? 'cursor-crosshair'
            : 'cursor-grab active:cursor-grabbing'
        }`}
        onPointerDown={handleSvgPointerDown}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onPointerLeave={handleSvgPointerUp}
      >
        <defs>
          <pattern
            id="circuit-dot-grid"
            width={GRID_SIZE * 2}
            height={GRID_SIZE * 2}
            patternUnits="userSpaceOnUse"
          >
            <circle cx={GRID_SIZE} cy={GRID_SIZE} r={1.1} fill="var(--canvas-grid-dot)" />
          </pattern>

          <filter id="wire-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g transform={`translate(${viewport.x}, ${viewport.y}) scale(${viewport.zoom})`}>
          <rect
            x={-24000}
            y={-24000}
            width={48000}
            height={48000}
            fill="url(#circuit-dot-grid)"
            pointerEvents="none"
          />
          <MemoizedWorldLayers
            visibleBreadboardParts={visibleBreadboardParts}
            visibleRegularParts={visibleRegularParts}
            visibleWires={visibleWires}
            breadboardSeatings={breadboardSeatings}
            displayParts={displayParts}
            totalWireCount={displayWires.length}
            partMap={partMap}
            pinPositions={pinPositions}
            wireRoutes={wireRoutes}
            activeNetInfo={activeNetInfo}
            selectedPartIds={selectedPartIds}
            selectedWireSet={selectedWireSet}
            highlightedPartSet={highlightedPartSet}
            highlightedPinSet={highlightedPinSet}
            highlightedWireSet={highlightedWireSet}
            activeHighlightedNetId={activeHighlightedNetId}
            partsInHighlightedNet={partsInHighlightedNet}
            isRunning={isRunning}
            isDarkTheme={isDarkTheme}
            isLiteEffective={isLiteEffective}
            hasTidyPreview={Boolean(tidyPreview)}
            wireSettings={wireSettings}
            snapshotPartStates={snapshot?.partStates}
            snapshotWireMetrics={snapshot?.wireMetrics}
            zoomPinLabels={viewport.zoom >= 1.35}
            zoomBoardLabels={viewport.zoom >= 1.85}
            hoveredPinPartId={hoveredPin?.partInstanceId ?? null}
            hoveredPinId={hoveredPin?.pin.id ?? null}
            draftFromPartId={draftFrom?.partInstanceId ?? null}
            draftFromPinId={draftFrom?.pinId ?? null}
            hoveredBreadboardHoleKey={hoveredBreadboardHoleKey}
            draftBreadboardHoleKey={draftBreadboardHoleKey}
            hoveredWireId={hoveredWire?.wireId ?? null}
            seatedHoleKeys={seatedHoleKeys}
            connectedHighlightHoleKeys={connectedHighlightHoleKeys}
            seatedKeySig={seatedKeySig}
            connKeySig={connKeySig}
            diagPinKeyPrefix={diagPinKeyPrefix}
            onPartPointerDown={handlePartPointerDownStable}
            onPinClick={handlePinClickStable}
            onPinPointerDown={handlePinPointerDownStable}
            onPinHover={handlePinHoverStable}
            onWireClick={handleWireClickStable}
            onWireMouseMove={handleWireMouseMoveStable}
            onWireMouseLeave={handleWireMouseLeaveStable}
            onWireHandlePointerDown={handleWireHandlePointerDownStable}
          />

            {marqueeBox && (
              <rect
                data-testid="marquee-box"
                x={Math.min(marqueeBox.x1, marqueeBox.x2)}
                y={Math.min(marqueeBox.y1, marqueeBox.y2)}
                width={Math.abs(marqueeBox.x2 - marqueeBox.x1)}
                height={Math.abs(marqueeBox.y2 - marqueeBox.y1)}
                fill="rgba(255, 122, 61, 0.12)"
                stroke="#ff7a3d"
                strokeWidth={1.6}
                strokeDasharray="5 4"
                pointerEvents="none"
              />
            )}

            {draftFromPos && (
              <g pointerEvents="none">
                <path
                  d={buildWirePath(draftFromPos, draftTargetPos ?? draftCursor, {
                    isBreadboardJumper: Boolean(
                      draftFrom &&
                        partMap.get(draftFrom.partInstanceId) &&
                        isBreadboardPartId(partMap.get(draftFrom.partInstanceId)!.partId)
                    ),
                  })}
                  fill="none"
                  stroke={wireColor}
                  strokeWidth={3}
                  strokeDasharray="6 5"
                  strokeLinecap="round"
                  opacity={0.88}
                />
                <circle
                  cx={draftFromPos.x}
                  cy={draftFromPos.y}
                  r={3.5}
                  fill={wireColor}
                  stroke="#0b0e14"
                  strokeWidth={1.2}
                />
                {draftTargetPos && (
                  <circle
                    cx={draftTargetPos.x}
                    cy={draftTargetPos.y}
                    r={4.2}
                    fill={wireColor}
                    stroke="#ffffff"
                    strokeWidth={1.4}
                  />
                )}
              </g>
            )}

            {/* Attached Virtual Multimeter & Oscilloscope Probe Badges */}
            {[
              { probe: multimeterPosProbe, label: 'V+', fill: '#f43f5e' },
              { probe: multimeterComProbe, label: 'COM', fill: '#14b8a6' },
              { probe: scopeCh1Probe, label: 'CH1', fill: '#ff7a3d' },
              { probe: scopeCh2Probe, label: 'CH2', fill: '#2dd4bf' },
            ].map(({ probe, label, fill }, idx) => {
              if (!probe) return null;
              const pPart = partMap.get(probe.partInstanceId);
              const pPin = normalizeLegacyBreadboardPinId(pPart?.partId ?? '', probe.pinId);
              const pos = pinPositions.get(makePinKey(probe.partInstanceId, pPin));
              if (!pos) return null;
              const offsetY = -14 - idx * 2;
              return (
                <g key={`${label}-${probe.partInstanceId}-${probe.pinId}`} pointerEvents="none">
                  <circle cx={pos.x} cy={pos.y} r={5.5} fill="none" stroke={fill} strokeWidth={2} />
                  <rect x={pos.x + 6} y={pos.y + offsetY - 9} width={28} height={14} rx={5} fill="#0b0e14" stroke={fill} strokeWidth={1.2} />
                  <text
                    x={pos.x + 20}
                    y={pos.y + offsetY}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize={7.5}
                    fontWeight={700}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {label}
                  </text>
                </g>
              );
            })}
        </g>
      </svg>

      {parts.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="glass-panel max-w-sm px-6 py-5 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Drag parts from the left shelf onto the canvas
            </p>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              Plug parts onto a breadboard or click any pin/hole to draw wires, then toggle RUN for live readings.
            </p>
          </div>
        </div>
      )}

      {/* Pin or Breadboard Hole hover label */}
      {hoveredPin && (
        <div
          className="glass-pill pointer-events-none absolute z-20 flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] shadow-lg"
          style={{
            left: hoveredPin.worldX * viewport.zoom + viewport.x + 12,
            top: hoveredPin.worldY * viewport.zoom + viewport.y - 18,
          }}
        >
          <span className="font-semibold text-[var(--text-primary)]">
            {hoveredIsBreadboard && hoveredPart
              ? formatBreadboardHoverLabel(hoveredPart, hoveredPin.pin.id)
              : hoveredPin.pin.name}
          </span>
          {!hoveredIsBreadboard && (
            <span className="rounded-full bg-orange-500/20 px-1.5 py-0.5 font-mono text-[10px] uppercase text-orange-800 dark:text-orange-200">
              {hoveredPin.pin.electricalType}
            </span>
          )}
          {hoveredIsBreadboard && !/^(tp|tn|bp|bn)\d+$/.test(hoveredPin.pin.id) && (
            <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] text-amber-800 dark:text-amber-200">
              {getBreadboardPinSubLabel(hoveredPin.pin.id)}
            </span>
          )}
          {isRunning && snapshot && (
            <span className="font-mono text-[10px] font-semibold text-teal-800 dark:text-teal-200">
              {formatVoltage(
                snapshot.partStates[hoveredPin.partInstanceId]?.pinVoltages[hoveredPin.pin.id] ?? 0
              )}
            </span>
          )}
        </div>
      )}

      {/* Show connections toggle pill (OFF by default) */}
      <button
        type="button"
        role="switch"
        aria-checked={showBreadboardConnections}
        onClick={toggleShowBreadboardConnections}
        title="When enabled, softly highlights all breadboard holes electrically connected to the hovered hole"
        className={`glass-pill glass-focus absolute top-3.5 z-20 flex items-center gap-2 px-3 py-1.5 text-xs font-medium transition-all ${
          isInspectorOpen ? 'right-[316px]' : 'right-16'
        } ${
          showBreadboardConnections
            ? 'border-emerald-400/55 bg-emerald-500/20 text-[var(--text-primary)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
        }`}
      >
        <span
          className={`h-2.5 w-2.5 rounded-full border transition ${
            showBreadboardConnections
              ? 'border-emerald-200 bg-emerald-400 shadow-[0_0_8px_rgba(74,222,128,0.85)]'
              : 'border-white/40 bg-slate-500/50'
          }`}
          aria-hidden="true"
        />
        <span>Show connections</span>
      </button>

      {/* Wire hover tooltip showing endpoints (+ live current/voltage when running) */}
      {hoveredWireObj && hoveredWire && containerRect && (
        <div
          className="glass-pill pointer-events-none absolute z-20 flex items-center gap-2 px-3 py-1 font-mono text-[11px] font-semibold text-[var(--text-primary)] shadow-lg"
          style={{
            left: hoveredWire.clientX - containerRect.left + 12,
            top: hoveredWire.clientY - containerRect.top - 28,
          }}
        >
          <span>
            {formatReadableEndpoint(hoveredWireObj.from)} →{' '}
            {formatReadableEndpoint(hoveredWireObj.to)}
          </span>
          {isRunning && hoveredWireMetrics && (
            <>
              <span className="opacity-50">•</span>
              <span className="text-teal-700 dark:text-teal-300">
                {formatCurrent(hoveredWireMetrics.current)}
              </span>
              <span className="opacity-50">•</span>
              <span>{formatVoltage(hoveredWireMetrics.voltage)}</span>
            </>
          )}
        </div>
      )}

      {draftFrom && (
        <div className="glass-pill pointer-events-none absolute left-1/2 top-4 z-20 -translate-x-1/2 px-4 py-1.5 text-xs font-medium text-[var(--text-primary)]">
          Click another pin or hole to connect wire • Press <kbd className="font-mono">Esc</kbd> to cancel
        </div>
      )}

      {probeMode !== 'none' && (
        <div
          data-testid="probe-mode-banner"
          className="glass-pill pointer-events-none absolute left-1/2 top-4 z-20 -translate-x-1/2 border border-orange-400/50 px-4 py-1.5 text-xs font-semibold text-orange-200 shadow-lg"
        >
          Click any component pin or breadboard hole to attach probe ({probeMode}) • Press{' '}
          <kbd className="font-mono">Esc</kbd> to cancel
        </div>
      )}

      {/* Tidy Preview & Post-Apply Undo Bar */}
      {tidyPreview && (
        <div
          role="region"
          aria-label="Tidy layout preview"
          className="glass-pill absolute left-1/2 top-3.5 z-30 flex -translate-x-1/2 items-center gap-3 px-4 py-1.5 text-xs shadow-xl"
        >
          <span className="font-medium text-[var(--text-primary)]">
            Tidy Preview ({tidyPreview.scopeLabel}): {tidyPreview.movedPartsCount} moved,{' '}
            {tidyPreview.routedWiresCount} routed
          </span>
          <button
            type="button"
            onClick={() => {
              applyTidySnapshot(tidyPreview.nextParts, tidyPreview.nextWires);
              setTidyPreview(null);
              setLastTidyAppliedAt(Date.now());
            }}
            className="glass-accent-btn rounded-full px-3 py-1 text-xs font-semibold"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={() => setTidyPreview(null)}
            className="rounded-full border border-white/30 bg-white/15 px-3 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-white/25"
          >
            Cancel
          </button>
        </div>
      )}

      {!tidyPreview && lastTidyAppliedAt && (
        <div className="glass-pill absolute left-1/2 top-3.5 z-20 flex -translate-x-1/2 items-center gap-2.5 px-3.5 py-1 text-xs shadow-lg">
          <span className="text-[var(--text-primary)]">Circuit tidied</span>
          <button
            type="button"
            onClick={() => {
              undo();
              setLastTidyAppliedAt(null);
            }}
            className="glass-accent-btn rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={() => setLastTidyAppliedAt(null)}
            className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Smart Checker visible "Fix wiring" banner when layout is messy or overlapping */}
      {!tidyPreview &&
        !lastTidyAppliedAt &&
        diagnostics.some((d) => d.id === 'global_messy_wiring') && (
          <div
            data-testid="fix-wiring-suggestion"
            className="glass-pill absolute left-1/2 top-3.5 z-20 flex -translate-x-1/2 items-center gap-2.5 border border-amber-400/50 bg-amber-500/15 px-3.5 py-1 text-xs shadow-lg"
          >
            <span className="font-medium text-[var(--text-primary)]">
              Messy or overlapping wiring detected
            </span>
            <button
              type="button"
              onClick={handleFixWiringNow}
              className="glass-accent-btn rounded-full px-3 py-0.5 text-[11px] font-semibold"
            >
              Fix wiring
            </button>
          </div>
        )}

      {/* Quick multi-wire selection action bar (recolor all selected wires, drag midpoint handle, or delete) */}
      {selectedWireSet.size >= 1 && !tidyPreview && (
        <div
          data-testid="wire-selection-bar"
          className="glass-pill absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 px-3.5 py-1.5 text-xs shadow-xl"
        >
          <span className="font-mono text-[11px] font-semibold text-[var(--text-primary)]">
            {selectedWireSet.size} wire{selectedWireSet.size > 1 ? 's' : ''}
          </span>
          <div className="flex items-center gap-1" role="group" aria-label="Recolor selected wires">
            {WIRE_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-label={`Recolor wire ${c.label}`}
                title={`Recolor ${c.label}`}
                onClick={() => setWiresColor(Array.from(selectedWireSet), c.hex)}
                className="h-4 w-4 rounded-full border border-white/60 transition hover:scale-125"
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={deleteSelected}
            className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-500/35 dark:text-rose-200"
          >
            Delete
          </button>
          <button
            type="button"
            onClick={clearSelection}
            className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
};
