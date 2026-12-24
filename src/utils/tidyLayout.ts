import { computeBreadboardSeatings, isBreadboardPartId } from '@/parts/definitions/breadboard';
import { PartDefinition, PartInstance, WireInstance } from '@/parts/types';
import { snapToGrid } from './geometry';
import { getPartWorldBox, WorldBox } from './wireRouter';

export interface TidyPlanResult {
  nextParts: PartInstance[];
  nextWires: WireInstance[];
  movedPartsCount: number;
  routedWiresCount: number;
  scopeLabel: string;
}

interface LayoutUnit {
  id: string;
  parts: PartInstance[];
  box: WorldBox;
  movable: boolean;
}

function boxesOverlap(a: WorldBox, b: WorldBox, pad = 20): boolean {
  return !(
    a.maxX + pad <= b.minX ||
    b.maxX + pad <= a.minX ||
    a.maxY + pad <= b.minY ||
    b.maxY + pad <= a.minY
  );
}

/**
 * Computes a clean, non-overlapping, row-aligned layout for either the current selection
 * or the entire circuit, plus clean wire ordering, while NEVER changing any electrical connections.
 */
export function computeTidyLayout(params: {
  parts: PartInstance[];
  wires: WireInstance[];
  selectedPartIds: string[];
  selectedWireIds: string[];
  getDef: (partId: string) => PartDefinition | undefined;
  gridSnap?: boolean;
}): TidyPlanResult {
  const { parts, wires, selectedPartIds, selectedWireIds, getDef, gridSnap = true } = params;

  const hasSelection = selectedPartIds.length > 0 || selectedWireIds.length > 0;
  const selectedPartSet = new Set(selectedPartIds);
  const scopeLabel = hasSelection ? 'Selection' : 'Entire Project';

  if (parts.length === 0) {
    return {
      nextParts: [],
      nextWires: wires.map((w) => ({ ...w })),
      movedPartsCount: 0,
      routedWiresCount: 0,
      scopeLabel,
    };
  }

  // Group breadboards together with any components physically seated in their holes so Tidy
  // moves each board + plugged parts rigidly as one cluster and NEVER disconnects a seated leg!
  const seatings = computeBreadboardSeatings(parts, getDef);
  const partToBoard = new Map<string, string>();
  for (const s of seatings) {
    partToBoard.set(s.partInstanceId, s.boardInstanceId);
  }

  const clusterMembers = new Map<string, PartInstance[]>();
  for (const p of parts) {
    const hostBoard = partToBoard.get(p.instanceId);
    const rootId = hostBoard ?? p.instanceId;
    const list = clusterMembers.get(rootId) ?? [];
    list.push(p);
    clusterMembers.set(rootId, list);
  }

  const units: LayoutUnit[] = [];
  for (const [rootId, members] of clusterMembers.entries()) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const m of members) {
      const def = getDef(m.partId);
      if (!def) continue;
      const b = getPartWorldBox(m, def, 0);
      minX = Math.min(minX, b.minX);
      minY = Math.min(minY, b.minY);
      maxX = Math.max(maxX, b.maxX);
      maxY = Math.max(maxY, b.maxY);
    }
    const isSelectedCluster =
      !hasSelection ||
      (selectedPartIds.length > 0 && members.some((m) => selectedPartSet.has(m.instanceId)));
    units.push({
      id: rootId,
      parts: members,
      box: { instanceId: rootId, minX, minY, maxX, maxY },
      movable: isSelectedCluster,
    });
  }

  const movableUnits = units.filter((u) => u.movable);
  const fixedBoxes = units.filter((u) => !u.movable).map((u) => u.box);
  const movedOffsets = new Map<string, { dx: number; dy: number }>();

  if (movableUnits.length > 0) {
    // Anchor top-left near the existing bounding box origin (clean on 10px grid)
    const anchorX = snapToGrid(
      Math.max(40, Math.min(...movableUnits.map((u) => u.box.minX))),
      gridSnap || true
    );
    const anchorY = snapToGrid(
      Math.max(40, Math.min(...movableUnits.map((u) => u.box.minY))),
      gridSnap || true
    );

    // Group movable units into rows by vertical center proximity
    const sortedByY = [...movableUnits].sort(
      (a, b) => (a.box.minY + a.box.maxY) / 2 - (b.box.minY + b.box.maxY) / 2
    );

    const rows: LayoutUnit[][] = [];
    for (const unit of sortedByY) {
      const centerY = (unit.box.minY + unit.box.maxY) / 2;
      const lastRow = rows[rows.length - 1];
      if (!lastRow) {
        rows.push([unit]);
      } else {
        const lastAvgY =
          lastRow.reduce((sum, u) => sum + (u.box.minY + u.box.maxY) / 2, 0) / lastRow.length;
        // Group parts whose vertical centers are within 90px onto the same aligned row
        if (Math.abs(centerY - lastAvgY) <= 90) {
          lastRow.push(unit);
        } else {
          rows.push([unit]);
        }
      }
    }

    // Wrap single overly crowded rows cleanly while preserving aligned horizontal flow
    const maxRowWidth = Math.max(
      760,
      ...movableUnits.map((u) => u.box.maxX - u.box.minX + 120)
    );
    const normalizedRows: LayoutUnit[][] = [];
    for (const row of rows) {
      row.sort((a, b) => a.box.minX - b.box.minX);
      let currentChunk: LayoutUnit[] = [];
      let currentW = 0;
      for (const u of row) {
        const w = u.box.maxX - u.box.minX;
        if (currentChunk.length > 0 && currentW + w + 50 > maxRowWidth) {
          normalizedRows.push(currentChunk);
          currentChunk = [u];
          currentW = w;
        } else {
          currentChunk.push(u);
          currentW += w + 50;
        }
      }
      if (currentChunk.length > 0) normalizedRows.push(currentChunk);
    }

    const gapX = 50;
    const gapY = 50;
    let cursorY = anchorY;

    for (const row of normalizedRows) {
      const rowHeight = Math.max(...row.map((u) => u.box.maxY - u.box.minY));
      let cursorX = anchorX;

      for (const u of row) {
        const w = u.box.maxX - u.box.minX;
        const h = u.box.maxY - u.box.minY;
        // Vertically center smaller parts nicely within their row band on 10px grid
        let targetMinY = snapToGrid(cursorY + Math.max(0, (rowHeight - h) / 2), true);
        let targetMinX = snapToGrid(cursorX, true);

        // Avoid overlapping any unselected fixed parts when scoping to selection
        let guard = 0;
        while (guard < 40) {
          const candidateBox: WorldBox = {
            instanceId: u.id,
            minX: targetMinX,
            maxX: targetMinX + w,
            minY: targetMinY,
            maxY: targetMinY + h,
          };
          const clash = fixedBoxes.find((fb) => boxesOverlap(candidateBox, fb, 20));
          if (!clash) break;
          targetMinX = snapToGrid(clash.maxX + gapX, true);
          guard++;
        }

        const dx = targetMinX - u.box.minX;
        const dy = targetMinY - u.box.minY;
        for (const member of u.parts) {
          movedOffsets.set(member.instanceId, { dx, dy });
        }
        // Track placed unit as occupied so nothing else can overlap it
        fixedBoxes.push({
          instanceId: u.id,
          minX: targetMinX,
          maxX: targetMinX + w,
          minY: targetMinY,
          maxY: targetMinY + h,
        });

        cursorX = snapToGrid(targetMinX + w + gapX, true);
      }

      cursorY = snapToGrid(cursorY + rowHeight + gapY, true);
    }
  }

  let movedPartsCount = 0;
  const nextParts: PartInstance[] = parts.map((p) => {
    const delta = movedOffsets.get(p.instanceId);
    if (!delta) return { ...p, props: { ...p.props } };
    if (Math.abs(delta.dx) > 0.1 || Math.abs(delta.dy) > 0.1) movedPartsCount++;
    return {
      ...p,
      x: p.x + delta.dx,
      y: p.y + delta.dy,
      props: { ...p.props },
    };
  });

  // Sort wires cleanly (short spans first so long trunks route cleanly outside without tangling)
  // and stagger bundle lane offsets without touching wire endpoints or connections
  const nextPartMap = new Map(nextParts.map((p) => [p.instanceId, p]));
  const selectedWireSet = new Set(selectedWireIds);
  const wireSpan = (w: WireInstance) => {
    const a = nextPartMap.get(w.from.partInstanceId);
    const b = nextPartMap.get(w.to.partInstanceId);
    if (!a || !b) return 0;
    const isBoardWire = isBreadboardPartId(a.partId) || isBreadboardPartId(b.partId);
    return Math.hypot(a.x - b.x, a.y - b.y) + (isBoardWire ? 10 : 0);
  };

  const orderedWires = [...wires]
    .sort((a, b) => wireSpan(a) - wireSpan(b))
    .map((w, idx) => {
      const inScope =
        !hasSelection ||
        selectedWireSet.has(w.id) ||
        selectedPartSet.has(w.from.partInstanceId) ||
        selectedPartSet.has(w.to.partInstanceId);
      return {
        ...w,
        from: { ...w.from },
        to: { ...w.to },
        routeOffset: inScope ? (idx % 3) * 4 : w.routeOffset,
      };
    });

  return {
    nextParts,
    nextWires: orderedWires,
    movedPartsCount,
    routedWiresCount: orderedWires.length,
    scopeLabel,
  };
}
