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
import { PartInstance, PinDefinition, WireEndpoint } from '@/parts/types';
import { CircuitSnapshot, useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { useUiStore } from '@/state/useUiStore';
import { buildCircuitNetlist, makePinKey } from '@/engine/netlist';
import { EMPTY_RUNTIME_STATE } from '@/engine/types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';
import { BACKDROP_THEMES } from '@/app/themes';
import { buildWirePath, getPinWorldPosition, GRID_SIZE, snapToGrid } from '@/utils/geometry';
import { getSemanticWireColor, routeAllWires } from '@/utils/wireRouter';
import { RadialDialMenu } from '@/components/glass/RadialDialMenu';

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
  const tidyPreview = useUiStore((s) => s.tidyPreview);
  const setTidyPreview = useUiStore((s) => s.setTidyPreview);
  const lastTidyAppliedAt = useUiStore((s) => s.lastTidyAppliedAt);
  const setLastTidyAppliedAt = useUiStore((s) => s.setLastTidyAppliedAt);

  const setViewport = useCircuitStore((s) => s.setViewport);
  const selectPart = useCircuitStore((s) => s.selectPart);
  const selectWire = useCircuitStore((s) => s.selectWire);
  const clearSelection = useCircuitStore((s) => s.clearSelection);
  const addPart = useCircuitStore((s) => s.addPart);
  const moveParts = useCircuitStore((s) => s.moveParts);
  const commitSnapshot = useCircuitStore((s) => s.commitSnapshot);
  const updatePartProps = useCircuitStore((s) => s.updatePartProps);
  const addWire = useCircuitStore((s) => s.addWire);
  const applyTidySnapshot = useCircuitStore((s) => s.applyTidySnapshot);
  const undo = useCircuitStore((s) => s.undo);

  const isDarkTheme = BACKDROP_THEMES[backdrop].isDark;

  const [hoveredPin, setHoveredPin] = useState<HoveredPinInfo | null>(null);
  const [hoveredWire, setHoveredWire] = useState<HoveredWireInfo | null>(null);
  const [selectedHole, setSelectedHole] = useState<WireEndpoint | null>(null);
  const [draftFrom, setDraftFrom] = useState<WireEndpoint | null>(null);
  const [draftCursor, setDraftCursor] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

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

  const handleWheel = useCallback(
    (e: WheelEvent) => {
      e.preventDefault();
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return;
      const pointerX = e.clientX - rect.left;
      const pointerY = e.clientY - rect.top;
      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.91;
      setViewport((prev) => {
        const nextZoom = Math.min(2.6, Math.max(0.35, prev.zoom * zoomFactor));
        const scale = nextZoom / prev.zoom;
        return {
          zoom: nextZoom,
          x: pointerX - (pointerX - prev.x) * scale,
          y: pointerY - (pointerY - prev.y) * scale,
        };
      });
    },
    [setViewport]
  );

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    svg.addEventListener('wheel', handleWheel, { passive: false });
    return () => svg.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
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
    if (draftFrom) {
      setDraftCursor(world);
    }

    if (panRef.current?.active) {
      const dx = e.clientX - panRef.current.startClientX;
      const dy = e.clientY - panRef.current.startClientY;
      setViewport({
        x: panRef.current.startVpX + dx,
        y: panRef.current.startVpY + dy,
      });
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

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const partId = e.dataTransfer.getData('application/circuitforge-part');
    if (!partId) return;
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
            width={GRID_SIZE * 2 * viewport.zoom}
            height={GRID_SIZE * 2 * viewport.zoom}
            x={viewport.x % (GRID_SIZE * 2 * viewport.zoom)}
            y={viewport.y % (GRID_SIZE * 2 * viewport.zoom)}
            patternUnits="userSpaceOnUse"
          >
            <circle
              cx={GRID_SIZE * viewport.zoom}
              cy={GRID_SIZE * viewport.zoom}
              r={Math.max(0.85, 1.15 * Math.min(1.2, viewport.zoom))}
              fill="var(--canvas-grid-dot)"
            />
          </pattern>

          <filter id="wire-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect width="100%" height="100%" fill="url(#circuit-dot-grid)" pointerEvents="none" />

        <g transform={`translate(${viewport.x}, ${viewport.y}) scale(${viewport.zoom})`}>
          {/* LAYER 1: Breadboards (always underneath components & wires) */}
          <g>
            {breadboardParts.map((part) => {
              const def = getPartDefinition(part.partId);
              if (!def) return null;
              const isSelected = selectedPartIds.includes(part.instanceId);
              const isDiagPart = highlightedPartSet.has(part.instanceId);
              const runtime = snapshot?.partStates[part.instanceId] ?? EMPTY_RUNTIME_STATE;
              const cx = def.width / 2;
              const cy = def.height / 2;

              return (
                <g
                  key={part.instanceId}
                  transform={`translate(${part.x}, ${part.y}) rotate(${part.rotation}, ${cx}, ${cy})`}
                  onPointerDown={(e) => handlePartPointerDown(e, part)}
                  className="cursor-move"
                >
                  {isDiagPart && (
                    <rect
                      x={-11}
                      y={-11}
                      width={def.width + 22}
                      height={def.height + 22}
                      rx={16}
                      fill="rgba(239, 68, 68, 0.1)"
                      stroke="#ef4444"
                      strokeWidth={2.2}
                      pointerEvents="none"
                    >
                      <animate attributeName="opacity" values="1;0.35;1" dur="0.9s" repeatCount="indefinite" />
                    </rect>
                  )}

                  {isSelected && (
                    <rect
                      x={-8}
                      y={-8}
                      width={def.width + 16}
                      height={def.height + 16}
                      rx={14}
                      fill="rgba(255, 122, 61, 0.08)"
                      stroke="#ff7a3d"
                      strokeWidth={1.6}
                      strokeDasharray="5 4"
                      pointerEvents="none"
                    />
                  )}

                  {def.renderSvg({
                    instance: part,
                    isSelected,
                    isRunning,
                    isDarkTheme,
                    runtime,
                  })}

                  {/* Active highlight & seating rings ONLY on relevant breadboard holes for 60fps */}
                  {def.pins.map((pin) => {
                    const key = makePinKey(part.instanceId, pin.id);
                    const isHoverHole = hoveredBreadboardHoleKey === key;
                    const isDraftHole = draftBreadboardHoleKey === key;
                    const isConnHighlight =
                      connectedHighlightHoleKeys.has(key) && !isHoverHole && !isDraftHole;
                    const isDiagPin = highlightedPinSet.has(key);
                    const isSeated = seatedHoleKeys.has(key);

                    if (
                      !isHoverHole &&
                      !isDraftHole &&
                      !isConnHighlight &&
                      !isDiagPin &&
                      !isSeated &&
                      viewport.zoom < 1.85
                    ) {
                      return null;
                    }

                    return (
                      <g key={pin.id} transform={`translate(${pin.x}, ${pin.y})`} pointerEvents="none">
                        {isSeated && (
                          <circle
                            r={4.1}
                            fill="rgba(255, 122, 61, 0.25)"
                            stroke="#ff7a3d"
                            strokeWidth={1.2}
                          />
                        )}
                        {isConnHighlight && (
                          <circle
                            r={4.4}
                            fill="rgba(34, 197, 94, 0.16)"
                            stroke="rgba(74, 222, 128, 0.72)"
                            strokeWidth={1.25}
                          />
                        )}
                        {isDraftHole && !isHoverHole && (
                          <circle
                            r={5.2}
                            fill="rgba(255, 122, 61, 0.3)"
                            stroke="#ff7a3d"
                            strokeWidth={1.8}
                          />
                        )}
                        {isHoverHole && (
                          <circle
                            r={5.4}
                            fill="rgba(250, 204, 21, 0.34)"
                            stroke="#facc15"
                            strokeWidth={2.1}
                          />
                        )}
                        {isDiagPin && (
                          <circle
                            r={7}
                            fill="rgba(239, 68, 68, 0.28)"
                            stroke="#ef4444"
                            strokeWidth={1.8}
                          />
                        )}
                        {(viewport.zoom >= 1.85 && (isHoverHole || isDraftHole)) && (
                          <text
                            y={-7}
                            textAnchor="middle"
                            fontSize="6"
                            fontWeight="700"
                            fontFamily="JetBrains Mono, monospace"
                            fill="#ffedd5"
                            stroke="#0f172a"
                            strokeWidth="2"
                            paintOrder="stroke"
                          >
                            {pin.shortLabel ?? pin.id}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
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
                {/* Visibly seated metallic leg ferrule inside the hole */}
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

          {/* LAYER 3: Regular Components & Non-breadboard Pins */}
          <g>
            {regularParts.map((part) => {
              const def = getPartDefinition(part.partId);
              if (!def) return null;
              const isSelected = selectedPartIds.includes(part.instanceId);
              const isDiagPart = highlightedPartSet.has(part.instanceId);
              const dimmedByNet =
                Boolean(activeHighlightedNetId) && !partsInHighlightedNet.has(part.instanceId);
              const runtime = snapshot?.partStates[part.instanceId] ?? EMPTY_RUNTIME_STATE;
              const cx = def.width / 2;
              const cy = def.height / 2;

              return (
                <g
                  key={part.instanceId}
                  transform={`translate(${part.x}, ${part.y}) rotate(${part.rotation}, ${cx}, ${cy})`}
                  onPointerDown={(e) => handlePartPointerDown(e, part)}
                  className="cursor-move"
                  opacity={dimmedByNet ? 0.28 : 1}
                >
                  {isDiagPart && (
                    <rect
                      x={-11}
                      y={-11}
                      width={def.width + 22}
                      height={def.height + 22}
                      rx={16}
                      fill="rgba(239, 68, 68, 0.1)"
                      stroke="#ef4444"
                      strokeWidth={2.2}
                      pointerEvents="none"
                    >
                      <animate attributeName="opacity" values="1;0.35;1" dur="0.9s" repeatCount="indefinite" />
                    </rect>
                  )}

                  {isSelected && (
                    <rect
                      x={-8}
                      y={-8}
                      width={def.width + 16}
                      height={def.height + 16}
                      rx={14}
                      fill="rgba(255, 122, 61, 0.08)"
                      stroke="#ff7a3d"
                      strokeWidth={1.6}
                      strokeDasharray="5 4"
                      pointerEvents="none"
                    />
                  )}

                  {def.renderSvg({
                    instance: part,
                    isSelected,
                    isRunning,
                    isDarkTheme,
                    runtime,
                  })}

                  {def.pins.map((pin) => {
                    const isDraftSource =
                      draftFrom?.partInstanceId === part.instanceId && draftFrom.pinId === pin.id;
                    const isHovered =
                      hoveredPin?.partInstanceId === part.instanceId && hoveredPin.pin.id === pin.id;
                    const isDiagPin = highlightedPinSet.has(`${part.instanceId}:${pin.id}`);
                    const showZoomLabel = viewport.zoom >= 1.35 || isHovered || isDraftSource;
                    const labelDx = pin.side === 'left' ? -10 : pin.side === 'right' ? 10 : 0;
                    const labelDy = pin.side === 'top' ? -9 : pin.side === 'bottom' ? 15 : 3;
                    const textAnchor =
                      pin.side === 'left' ? 'end' : pin.side === 'right' ? 'start' : 'middle';
                    return (
                      <g
                        key={pin.id}
                        transform={`translate(${pin.x}, ${pin.y})`}
                        className="cursor-crosshair"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) =>
                          handlePinClick(e, { partInstanceId: part.instanceId, pinId: pin.id })
                        }
                        onMouseEnter={() => {
                          const worldPos = pinPositions.get(`${part.instanceId}:${pin.id}`);
                          if (worldPos) {
                            setHoveredPin({
                              partInstanceId: part.instanceId,
                              pin,
                              worldX: worldPos.x,
                              worldY: worldPos.y,
                            });
                          }
                        }}
                        onMouseLeave={() => setHoveredPin(null)}
                      >
                        <circle r={13} fill="transparent" />
                        {isDiagPin && (
                          <circle r={10.5} fill="rgba(239, 68, 68, 0.28)" stroke="#ef4444" strokeWidth={2.2}>
                            <animate attributeName="r" values="9;13;9" dur="0.8s" repeatCount="indefinite" />
                          </circle>
                        )}
                        <circle
                          r={isHovered || isDraftSource ? 6.8 : 5.2}
                          fill={
                            isDiagPin
                              ? '#ef4444'
                              : isDraftSource
                              ? '#ff7a3d'
                              : isHovered
                              ? '#facc15'
                              : '#18181b'
                          }
                          stroke={isDiagPin ? '#ffffff' : isDraftSource ? '#ffffff' : '#ff7a3d'}
                          strokeWidth={2.3}
                        />
                        {showZoomLabel && (
                          <text
                            x={labelDx}
                            y={labelDy}
                            textAnchor={textAnchor}
                            fontSize="7.2"
                            fontWeight="700"
                            fontFamily="JetBrains Mono, monospace"
                            fill="#ffedd5"
                            stroke="#0f172a"
                            strokeWidth="2.4"
                            paintOrder="stroke"
                            pointerEvents="none"
                          >
                            {pin.shortLabel ?? pin.id}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </g>

          {/* LAYER 4: Wires + Plug Tips (ABOVE breadboards & parts so wires are never hidden!) */}
          <g>
            {displayWires.map((wire) => {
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
              const isHoveredW = hoveredWire?.wireId === wire.id;
              const isDiagTarget = highlightedWireSet.has(wire.id);
              const wMetrics = snapshot?.wireMetrics[wire.id];
              const currentAmps = wMetrics?.current ?? 0;
              const hasCurrent = isRunning && currentAmps > 0.0001 && !tidyPreview;
              const flowDur = Math.max(0.25, Math.min(1.6, 0.025 / Math.max(0.005, currentAmps))).toFixed(2);
              const effectiveColor = wireSettings.colorByMeaning
                ? getSemanticWireColor(wire, displayParts, activeNetInfo, getPartDefinition)
                : wire.color;
              const isClassic = wireSettings.style === 'classic';
              const strokeW = isClassic
                ? Math.max(4.4, wireSettings.thickness + 0.9)
                : wireSettings.thickness;

              return (
                <g
                  key={wire.id}
                  className="cursor-pointer"
                  opacity={dimmedByNet ? 0.22 : 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedHole(null);
                    selectWire(wire.id, e.shiftKey);
                  }}
                  onMouseMove={(e) =>
                    setHoveredWire({ wireId: wire.id, clientX: e.clientX, clientY: e.clientY })
                  }
                  onMouseLeave={() => setHoveredWire(null)}
                >
                  <path d={d} fill="none" stroke="transparent" strokeWidth={16} />
                  {(isSelected || isDiagTarget || isHoveredW) && (
                    <path
                      d={d}
                      fill="none"
                      stroke={isDiagTarget ? '#ef4444' : isHoveredW ? '#22c55e' : '#ff7a3d'}
                      strokeWidth={isDiagTarget ? strokeW + 6.4 : strokeW + 5.2}
                      strokeOpacity={isDiagTarget ? 0.45 : isHoveredW ? 0.35 : 0.42}
                      strokeLinecap="round"
                    />
                  )}
                  {isClassic && (
                    <path
                      d={d}
                      fill="none"
                      stroke="#0b0e14"
                      strokeWidth={strokeW + 1.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  <path
                    d={d}
                    fill="none"
                    stroke={effectiveColor}
                    strokeWidth={strokeW}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    filter={hasCurrent && !isClassic ? 'url(#wire-glow)' : undefined}
                  />
                  {!isClassic && (
                    <path
                      d={d}
                      fill="none"
                      stroke="rgba(255,255,255,0.42)"
                      strokeWidth={Math.max(0.8, strokeW * 0.28)}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      pointerEvents="none"
                    />
                  )}
                  {hasCurrent && wireSettings.showCurrentDots && (
                    <path
                      d={d}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth={Math.max(2.0, strokeW * 0.68)}
                      strokeLinecap="round"
                      strokeDasharray="2 14"
                      opacity={0.9}
                      pointerEvents="none"
                    >
                      <animate
                        attributeName="stroke-dashoffset"
                        from={wMetrics?.fromPinToPin ? '32' : '0'}
                        to={wMetrics?.fromPinToPin ? '0' : '32'}
                        dur={`${flowDur}s`}
                        repeatCount="indefinite"
                      />
                    </path>
                  )}

                  {/* Jumper Wire Plug Tips seated visibly inside exact holes & pins */}
                  <g pointerEvents="none">
                    <circle
                      cx={fromPos.x}
                      cy={fromPos.y}
                      r={isClassic ? 4.4 : fromIsBoard ? 3.5 : 3.0}
                      fill={isClassic ? '#18181b' : effectiveColor}
                      stroke="#0b0e14"
                      strokeWidth={1.3}
                    />
                    <circle
                      cx={fromPos.x}
                      cy={fromPos.y}
                      r={isClassic ? 2.6 : 1.35}
                      fill={isClassic ? effectiveColor : '#fbbf24'}
                    />
                    {isClassic && (
                      <circle cx={fromPos.x} cy={fromPos.y} r={1.2} fill="#e2e8f0" />
                    )}
                    <circle
                      cx={toPos.x}
                      cy={toPos.y}
                      r={isClassic ? 4.4 : toIsBoard ? 3.5 : 3.0}
                      fill={isClassic ? '#18181b' : effectiveColor}
                      stroke="#0b0e14"
                      strokeWidth={1.3}
                    />
                    <circle
                      cx={toPos.x}
                      cy={toPos.y}
                      r={isClassic ? 2.6 : 1.35}
                      fill={isClassic ? effectiveColor : '#fbbf24'}
                    />
                    {isClassic && (
                      <circle cx={toPos.x} cy={toPos.y} r={1.2} fill="#e2e8f0" />
                    )}
                  </g>

                  {/* Wire / Net Label badge */}
                  {wire.label && routed?.midpoint && (
                    <g
                      transform={`translate(${routed.midpoint.x}, ${routed.midpoint.y})`}
                      pointerEvents="none"
                    >
                      <rect
                        x={-(wire.label.length * 3.3 + 6)}
                        y={-8}
                        width={wire.label.length * 6.6 + 12}
                        height={15}
                        rx={7.5}
                        fill="#0f172a"
                        stroke={effectiveColor}
                        strokeWidth={1.3}
                      />
                      <text
                        x={0}
                        y={2.5}
                        textAnchor="middle"
                        fontSize="8"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                        fill="#f8fafc"
                      >
                        {wire.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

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
          </g>

          {/* LAYER 5: Interactive Breadboard Hole Hit Targets (exact 9.8x9.8 cell per hole above wires so clicks hit the exact hole under pointer) */}
          <g>
            {breadboardParts.map((part) => {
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
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) =>
                        handlePinClick(e, { partInstanceId: part.instanceId, pinId: pin.id })
                      }
                      onMouseEnter={() => {
                        const worldPos = pinPositions.get(makePinKey(part.instanceId, pin.id));
                        if (worldPos) {
                          setHoveredPin({
                            partInstanceId: part.instanceId,
                            pin,
                            worldX: worldPos.x,
                            worldY: worldPos.y,
                          });
                        }
                      }}
                      onMouseLeave={() => setHoveredPin(null)}
                    />
                  ))}
                </g>
              );
            })}
          </g>

          {/* LAYER 6: Live Reading Pills */}
          <g pointerEvents="none">
            {displayParts.map((part) => {
              const def = getPartDefinition(part.partId);
              if (!def) return null;
              const runtime = snapshot?.partStates[part.instanceId] ?? EMPTY_RUNTIME_STATE;
              const liveReading = isRunning ? def.getLiveReading?.(runtime, part.props) : null;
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
        className={`glass-pill glass-focus absolute right-3.5 top-3.5 z-20 flex items-center gap-2 px-3 py-1.5 text-xs font-medium transition ${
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

      {/* Radial Dial Quick-Action Arc */}
      <div className="pointer-events-none absolute bottom-4 left-4 z-20">
        <RadialDialMenu />
      </div>
    </div>
  );
};
