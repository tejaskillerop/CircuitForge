import { isBreadboardPartId, normalizeLegacyBreadboardPinId } from '@/parts/definitions/breadboard';
import {
  CircuitNetInfo,
  PartDefinition,
  PartInstance,
  PinSide,
  WireInstance,
  WireStyle,
} from '@/parts/types';
import { buildWirePath, WorldPinPosition } from './geometry';

export interface Point2D {
  x: number;
  y: number;
}

export interface WorldBox {
  instanceId: string;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface RoutedWireGeometry {
  wireId: string;
  path: string;
  points: Point2D[];
  midpoint: Point2D;
  bridgeCount: number;
  crossedObstacle: boolean;
}

interface Segment2D {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  horizontal: boolean;
}

/**
 * Returns the padded world-space bounding box of a component accounting for rotation.
 */
export function getPartWorldBox(
  part: PartInstance,
  def: PartDefinition,
  pad = 0
): WorldBox {
  const isRotated = part.rotation === 90 || part.rotation === 270;
  const cx = part.x + def.width / 2;
  const cy = part.y + def.height / 2;
  const halfW = (isRotated ? def.height : def.width) / 2;
  const halfH = (isRotated ? def.width : def.height) / 2;
  return {
    instanceId: part.instanceId,
    minX: cx - halfW - pad,
    maxX: cx + halfW + pad,
    minY: cy - halfH - pad,
    maxY: cy + halfH + pad,
  };
}

function pointInsideBox(x: number, y: number, b: WorldBox): boolean {
  return x > b.minX && x < b.maxX && y > b.minY && y < b.maxY;
}

function segmentIntersectsBox(a: Point2D, b: Point2D, box: WorldBox): boolean {
  if (Math.max(a.x, b.x) <= box.minX || Math.min(a.x, b.x) >= box.maxX) return false;
  if (Math.max(a.y, b.y) <= box.minY || Math.min(a.y, b.y) >= box.maxY) return false;

  // Axis-aligned exact check
  if (Math.abs(a.x - b.x) < 0.01 || Math.abs(a.y - b.y) < 0.01) {
    return true;
  }

  // Sample interior along diagonal/curved segments
  for (let i = 1; i <= 8; i++) {
    const t = i / 9;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    if (pointInsideBox(x, y, box)) return true;
  }
  return false;
}

function sideUnitVector(side: PinSide): Point2D {
  switch (side) {
    case 'left':
      return { x: -1, y: 0 };
    case 'right':
      return { x: 1, y: 0 };
    case 'top':
      return { x: 0, y: -1 };
    case 'bottom':
      return { x: 0, y: 1 };
  }
}

function cubicMidpoint(
  from: WorldPinPosition,
  to: { x: number; y: number; side?: PinSide },
  isBreadboardJumper: boolean
): Point2D {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);

  let c1: Point2D;
  let c2: Point2D;
  if (isBreadboardJumper) {
    if (Math.abs(dx) >= 14) {
      const archDir = from.side === 'bottom' && to.side === 'bottom' ? 1 : -1;
      const arc = Math.min(72, Math.max(22, dist * 0.32));
      c1 = { x: from.x, y: from.y + archDir * arc };
      c2 = { x: to.x, y: to.y + archDir * arc };
    } else {
      const bow = Math.min(34, Math.max(16, dist * 0.48));
      c1 = { x: from.x - bow, y: from.y };
      c2 = { x: to.x - bow, y: to.y };
    }
  } else {
    const handle = Math.min(130, Math.max(32, dist * 0.42));
    const v1 = sideUnitVector(from.side);
    const v2 = to.side
      ? sideUnitVector(to.side)
      : { x: Math.sign(from.x - to.x) || 0, y: Math.sign(from.y - to.y) || 0 };
    c1 = { x: from.x + v1.x * handle, y: from.y + v1.y * handle };
    c2 = { x: to.x + v2.x * handle, y: to.y + v2.y * handle };
  }

  return {
    x: (from.x + 3 * c1.x + 3 * c2.x + to.x) / 8,
    y: (from.y + 3 * c1.y + 3 * c2.y + to.y) / 8,
  };
}

function simplifyPolyline(pts: Point2D[]): Point2D[] {
  if (pts.length <= 2) return pts;
  const deduped: Point2D[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const prev = deduped[deduped.length - 1];
    if (Math.hypot(pts[i].x - prev.x, pts[i].y - prev.y) > 0.25) {
      deduped.push(pts[i]);
    }
  }
  if (deduped.length <= 2) return deduped;

  const out: Point2D[] = [deduped[0]];
  for (let i = 1; i < deduped.length - 1; i++) {
    const a = out[out.length - 1];
    const b = deduped[i];
    const c = deduped[i + 1];
    const sameX = Math.abs(a.x - b.x) < 0.25 && Math.abs(b.x - c.x) < 0.25;
    const sameY = Math.abs(a.y - b.y) < 0.25 && Math.abs(b.y - c.y) < 0.25;
    if (sameX || sameY) continue;
    out.push(b);
  }
  out.push(deduped[deduped.length - 1]);
  return out;
}

function computePolylineMidpoint(pts: Point2D[]): Point2D {
  if (pts.length === 0) return { x: 0, y: 0 };
  if (pts.length === 1) return pts[0];
  let bestLen = -1;
  let bestMid: Point2D = {
    x: (pts[0].x + pts[pts.length - 1].x) / 2,
    y: (pts[0].y + pts[pts.length - 1].y) / 2,
  };
  for (let i = 0; i < pts.length - 1; i++) {
    const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    if (len > bestLen) {
      bestLen = len;
      bestMid = {
        x: (pts[i].x + pts[i + 1].x) / 2,
        y: (pts[i].y + pts[i + 1].y) / 2,
      };
    }
  }
  return bestMid;
}

function findCrossingsOnSegment(
  seg: Segment2D,
  priorSegs: Segment2D[]
): Point2D[] {
  const crossings: Point2D[] = [];
  const margin = 7;

  if (seg.horizontal) {
    const y = seg.y1;
    const minX = Math.min(seg.x1, seg.x2) + margin;
    const maxX = Math.max(seg.x1, seg.x2) - margin;
    if (maxX <= minX) return crossings;
    for (const p of priorSegs) {
      if (p.horizontal) continue;
      const vx = p.x1;
      const pMinY = Math.min(p.y1, p.y2) + 2;
      const pMaxY = Math.max(p.y1, p.y2) - 2;
      if (vx >= minX && vx <= maxX && y >= pMinY && y <= pMaxY) {
        if (!crossings.some((c) => Math.abs(c.x - vx) < 8)) {
          crossings.push({ x: vx, y });
        }
      }
    }
    crossings.sort((a, b) => (seg.x2 >= seg.x1 ? a.x - b.x : b.x - a.x));
  } else {
    const x = seg.x1;
    const minY = Math.min(seg.y1, seg.y2) + margin;
    const maxY = Math.max(seg.y1, seg.y2) - margin;
    if (maxY <= minY) return crossings;
    for (const p of priorSegs) {
      if (!p.horizontal) continue;
      const hy = p.y1;
      const pMinX = Math.min(p.x1, p.x2) + 2;
      const pMaxX = Math.max(p.x1, p.x2) - 2;
      if (hy >= minY && hy <= maxY && x >= pMinX && x <= pMaxX) {
        if (!crossings.some((c) => Math.abs(c.y - hy) < 8)) {
          crossings.push({ x, y: hy });
        }
      }
    }
    crossings.sort((a, b) => (seg.y2 >= seg.y1 ? a.y - b.y : b.y - a.y));
  }

  return crossings;
}

function polylineToSvgPath(
  pts: Point2D[],
  cornerRadius: number,
  priorSegs: Segment2D[],
  emitBridges: boolean
): { path: string; bridgeCount: number; newSegs: Segment2D[] } {
  if (pts.length < 2) {
    return { path: '', bridgeCount: 0, newSegs: [] };
  }

  const cmds: string[] = [`M ${pts[0].x} ${pts[0].y}`];
  const newSegs: Segment2D[] = [];
  let bridgeCount = 0;

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const segLen = Math.hypot(dx, dy);
    if (segLen < 0.1) continue;

    const prevSegLen =
      i > 0 ? Math.hypot(a.x - pts[i - 1].x, a.y - pts[i - 1].y) : Infinity;
    const nextSegLen =
      i + 2 < pts.length ? Math.hypot(pts[i + 2].x - b.x, pts[i + 2].y - b.y) : Infinity;

    const trimStart =
      i > 0 && cornerRadius > 0 ? Math.min(cornerRadius, segLen * 0.42, prevSegLen * 0.42) : 0;
    const trimEnd =
      i + 2 < pts.length && cornerRadius > 0
        ? Math.min(cornerRadius, segLen * 0.42, nextSegLen * 0.42)
        : 0;

    const ux = dx / segLen;
    const uy = dy / segLen;
    const startPt: Point2D =
      trimStart > 0 ? { x: a.x + ux * trimStart, y: a.y + uy * trimStart } : a;
    const endPt: Point2D =
      trimEnd > 0 ? { x: b.x - ux * trimEnd, y: b.y - uy * trimEnd } : b;

    if (i > 0 && trimStart > 0) {
      cmds.push(`Q ${a.x} ${a.y} ${startPt.x} ${startPt.y}`);
    }

    const isHorizontal = Math.abs(dy) < 0.15;
    const isVertical = Math.abs(dx) < 0.15;
    if (isHorizontal || isVertical) {
      const seg: Segment2D = {
        x1: startPt.x,
        y1: startPt.y,
        x2: endPt.x,
        y2: endPt.y,
        horizontal: isHorizontal,
      };
      newSegs.push(seg);

      if (emitBridges) {
        const crossings = findCrossingsOnSegment(seg, priorSegs);
        const hopR = 5;
        for (const c of crossings) {
          if (isHorizontal) {
            const dir = Math.sign(endPt.x - startPt.x);
            cmds.push(`L ${c.x - dir * hopR} ${c.y}`);
            cmds.push(`A ${hopR} ${hopR} 0 0 ${dir > 0 ? 1 : 0} ${c.x + dir * hopR} ${c.y}`);
          } else {
            const dir = Math.sign(endPt.y - startPt.y);
            cmds.push(`L ${c.x} ${c.y - dir * hopR}`);
            cmds.push(`A ${hopR} ${hopR} 0 0 ${dir > 0 ? 1 : 0} ${c.x} ${c.y + dir * hopR}`);
          }
          bridgeCount += 1;
        }
      }
    }

    cmds.push(`L ${endPt.x} ${endPt.y}`);
  }

  return { path: cmds.join(' '), bridgeCount, newSegs };
}

function snapGrid(val: number, step: number): number {
  return Math.round(val / step) * step;
}

interface AStarParams {
  start: Point2D;
  goal: Point2D;
  obstacles: WorldBox[];
  usedH: Set<string>;
  usedV: Set<string>;
  gridStep: number;
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
}

function edgeKeyH(y: number, x1: number, x2: number): string {
  const lx = Math.min(x1, x2);
  return `${y}:${lx}`;
}

function edgeKeyV(x: number, y1: number, y2: number): string {
  const ly = Math.min(y1, y2);
  return `${x}:${ly}`;
}

function runOrthogonalAStar(params: AStarParams): Point2D[] {
  const { start, goal, obstacles, usedH, usedV, gridStep, bounds } = params;
  const sx = snapGrid(start.x, gridStep);
  const sy = snapGrid(start.y, gridStep);
  const gx = snapGrid(goal.x, gridStep);
  const gy = snapGrid(goal.y, gridStep);

  if (sx === gx && sy === gy) {
    return [{ x: sx, y: sy }];
  }

  const keyOf = (x: number, y: number, dir: number) => `${x},${y},${dir}`;
  const isBlocked = (x: number, y: number) => {
    if ((x === sx && y === sy) || (x === gx && y === gy)) return false;
    return obstacles.some((b) => pointInsideBox(x, y, b));
  };

  interface Node {
    x: number;
    y: number;
    dir: number; // -1 none, 0 E, 1 S, 2 W, 3 N
    g: number;
    f: number;
    parent: Node | null;
  }

  const dirs = [
    { dx: gridStep, dy: 0, dir: 0 },
    { dx: 0, dy: gridStep, dir: 1 },
    { dx: -gridStep, dy: 0, dir: 2 },
    { dx: 0, dy: -gridStep, dir: 3 },
  ];

  const startNode: Node = {
    x: sx,
    y: sy,
    dir: -1,
    g: 0,
    f: Math.abs(gx - sx) + Math.abs(gy - sy),
    parent: null,
  };

  const open: Node[] = [startNode];
  const bestG = new Map<string, number>();
  bestG.set(keyOf(sx, sy, -1), 0);

  let iterations = 0;
  const maxIterations = 3500;

  while (open.length > 0 && iterations < maxIterations) {
    iterations++;
    // Pop lowest f
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const cur = open[bestIdx];
    open[bestIdx] = open[open.length - 1];
    open.pop();

    if (cur.x === gx && cur.y === gy) {
      const path: Point2D[] = [];
      let n: Node | null = cur;
      while (n) {
        path.push({ x: n.x, y: n.y });
        n = n.parent;
      }
      path.reverse();
      return path;
    }

    for (const d of dirs) {
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      if (nx < bounds.minX || nx > bounds.maxX || ny < bounds.minY || ny > bounds.maxY) {
        continue;
      }
      if (isBlocked(nx, ny)) continue;

      let stepCost = gridStep;
      if (cur.dir !== -1 && cur.dir !== d.dir) {
        stepCost += 28;
      }
      // Strong penalty for overlapping an existing collinear wire segment so parallel bundles shift lanes
      if (d.dy === 0 && usedH.has(edgeKeyH(ny, cur.x, nx))) {
        stepCost += 140;
      } else if (d.dx === 0 && usedV.has(edgeKeyV(nx, cur.y, ny))) {
        stepCost += 140;
      }

      const ng = cur.g + stepCost;
      const nKey = keyOf(nx, ny, d.dir);
      const prevBest = bestG.get(nKey);
      if (prevBest !== undefined && prevBest <= ng) continue;
      bestG.set(nKey, ng);

      const h = Math.abs(gx - nx) + Math.abs(gy - ny);
      open.push({
        x: nx,
        y: ny,
        dir: d.dir,
        g: ng,
        f: ng + h,
        parent: cur,
      });
    }
  }

  // Fallback outer detour around obstacles if grid cap was reached
  const bypassY =
    obstacles.length > 0
      ? Math.min(...obstacles.map((o) => o.minY)) - gridStep * 2
      : sy;
  return [
    { x: sx, y: sy },
    { x: sx, y: bypassY },
    { x: gx, y: bypassY },
    { x: gx, y: gy },
  ];
}

function buildOctilinearPoints(
  from: WorldPinPosition,
  to: WorldPinPosition,
  obstacles: WorldBox[]
): Point2D[] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const diag = Math.min(Math.abs(dx), Math.abs(dy), 32);

  // Check simple clean 45-degree chamfer paths (straight-then-45 vs 45-then-straight)
  const candidates: Point2D[][] = [];
  if (diag < 2) {
    candidates.push([
      { x: from.x, y: from.y },
      { x: to.x, y: to.y },
    ]);
  } else {
    const sx = Math.sign(dx);
    const sy = Math.sign(dy);
    const mid1 = { x: from.x + sx * diag, y: from.y + sy * diag };
    const mid2 = { x: to.x - sx * diag, y: to.y - sy * diag };
    candidates.push([
      { x: from.x, y: from.y },
      mid1,
      mid2,
      { x: to.x, y: to.y },
    ]);
    const horzFirst = Math.abs(dx) >= Math.abs(dy);
    const corner = horzFirst
      ? { x: to.x - sx * diag, y: from.y }
      : { x: from.x, y: to.y - sy * diag };
    candidates.push([
      { x: from.x, y: from.y },
      corner,
      { x: to.x, y: to.y },
    ]);
  }

  for (const cand of candidates) {
    let hits = false;
    for (let i = 0; i < cand.length - 1; i++) {
      if (obstacles.some((o) => segmentIntersectsBox(cand[i], cand[i + 1], o))) {
        hits = true;
        break;
      }
    }
    if (!hits) return cand;
  }

  // Detour above top obstacle with 45-degree chamfers
  const topEdge =
    obstacles.length > 0 ? Math.min(...obstacles.map((o) => o.minY)) - 22 : Math.min(from.y, to.y) - 24;
  const chamferA = Math.min(20, Math.abs(topEdge - from.y));
  const chamferB = Math.min(20, Math.abs(topEdge - to.y));
  const dirX = Math.sign(dx) || 1;
  return simplifyPolyline([
    { x: from.x, y: from.y },
    { x: from.x + dirX * chamferA, y: topEdge },
    { x: to.x - dirX * chamferB, y: topEdge },
    { x: to.x, y: to.y },
  ]);
}

/**
 * Computes SVG paths and midpoints for all wires according to the selected WireStyle.
 * Right-angle mode runs obstacle-avoiding orthogonal A* with pin bundling and bridge hops.
 */
export function routeAllWires(params: {
  wires: WireInstance[];
  parts: PartInstance[];
  pinPositions: Map<string, WorldPinPosition>;
  style: WireStyle;
  getDef: (partId: string) => PartDefinition | undefined;
}): Map<string, RoutedWireGeometry> {
  const { wires, parts, pinPositions, style, getDef } = params;
  const result = new Map<string, RoutedWireGeometry>();
  const partMap = new Map(parts.map((p) => [p.instanceId, p]));

  // Obstacles = padded bounding boxes of all non-breadboard components
  const baseObstacles: WorldBox[] = [];
  for (const part of parts) {
    if (isBreadboardPartId(part.partId)) continue;
    const def = getDef(part.partId);
    if (!def) continue;
    baseObstacles.push(getPartWorldBox(part, def, 8));
  }

  // Precompute pin fan indices so multiple wires on one pin bundle cleanly
  const pinWireList = new Map<string, string[]>();
  for (const w of wires) {
    const kA = `${w.from.partInstanceId}:${w.from.pinId}`;
    const kB = `${w.to.partInstanceId}:${w.to.pinId}`;
    const listA = pinWireList.get(kA) ?? [];
    listA.push(w.id);
    pinWireList.set(kA, listA);
    const listB = pinWireList.get(kB) ?? [];
    listB.push(w.id);
    pinWireList.set(kB, listB);
  }

  if (style === 'curved' || style === 'classic') {
    for (const w of wires) {
      const fromPart = partMap.get(w.from.partInstanceId);
      const toPart = partMap.get(w.to.partInstanceId);
      const fromPin = normalizeLegacyBreadboardPinId(fromPart?.partId ?? '', w.from.pinId);
      const toPin = normalizeLegacyBreadboardPinId(toPart?.partId ?? '', w.to.pinId);
      const fromPos = pinPositions.get(`${w.from.partInstanceId}:${fromPin}`);
      const toPos = pinPositions.get(`${w.to.partInstanceId}:${toPin}`);
      if (!fromPos || !toPos) continue;

      const isJumper =
        (fromPart ? isBreadboardPartId(fromPart.partId) : false) ||
        (toPart ? isBreadboardPartId(toPart.partId) : false);
      const path = buildWirePath(fromPos, toPos, { isBreadboardJumper: isJumper });
      const midpoint = cubicMidpoint(fromPos, toPos, isJumper);
      result.set(w.id, {
        wireId: w.id,
        path,
        points: [
          { x: fromPos.x, y: fromPos.y },
          { x: toPos.x, y: toPos.y },
        ],
        midpoint,
        bridgeCount: 0,
        crossedObstacle: false,
      });
    }
    return result;
  }

  if (style === 'straight') {
    for (const w of wires) {
      const fromPart = partMap.get(w.from.partInstanceId);
      const toPart = partMap.get(w.to.partInstanceId);
      const fromPin = normalizeLegacyBreadboardPinId(fromPart?.partId ?? '', w.from.pinId);
      const toPin = normalizeLegacyBreadboardPinId(toPart?.partId ?? '', w.to.pinId);
      const fromPos = pinPositions.get(`${w.from.partInstanceId}:${fromPin}`);
      const toPos = pinPositions.get(`${w.to.partInstanceId}:${toPin}`);
      if (!fromPos || !toPos) continue;
      result.set(w.id, {
        wireId: w.id,
        path: `M ${fromPos.x} ${fromPos.y} L ${toPos.x} ${toPos.y}`,
        points: [
          { x: fromPos.x, y: fromPos.y },
          { x: toPos.x, y: toPos.y },
        ],
        midpoint: { x: (fromPos.x + toPos.x) / 2, y: (fromPos.y + toPos.y) / 2 },
        bridgeCount: 0,
        crossedObstacle: false,
      });
    }
    return result;
  }

  if (style === 'octilinear') {
    for (const w of wires) {
      const fromPart = partMap.get(w.from.partInstanceId);
      const toPart = partMap.get(w.to.partInstanceId);
      const fromPin = normalizeLegacyBreadboardPinId(fromPart?.partId ?? '', w.from.pinId);
      const toPin = normalizeLegacyBreadboardPinId(toPart?.partId ?? '', w.to.pinId);
      const fromPos = pinPositions.get(`${w.from.partInstanceId}:${fromPin}`);
      const toPos = pinPositions.get(`${w.to.partInstanceId}:${toPin}`);
      if (!fromPos || !toPos) continue;
      const obs = baseObstacles.filter(
        (b) => b.instanceId !== w.from.partInstanceId && b.instanceId !== w.to.partInstanceId
      );
      const pts = buildOctilinearPoints(fromPos, toPos, obs);
      const { path } = polylineToSvgPath(pts, 4, [], false);
      result.set(w.id, {
        wireId: w.id,
        path,
        points: pts,
        midpoint: computePolylineMidpoint(pts),
        bridgeCount: 0,
        crossedObstacle: false,
      });
    }
    return result;
  }

  // Right-angle smart orthogonal routing (obstacle avoidance + pin bundling + bridge hops)
  const allXs: number[] = [];
  const allYs: number[] = [];
  for (const b of baseObstacles) {
    allXs.push(b.minX, b.maxX);
    allYs.push(b.minY, b.maxY);
  }
  for (const pos of pinPositions.values()) {
    allXs.push(pos.x);
    allYs.push(pos.y);
  }
  const minWorldX = allXs.length ? Math.min(...allXs) : 0;
  const maxWorldX = allXs.length ? Math.max(...allXs) : 800;
  const minWorldY = allYs.length ? Math.min(...allYs) : 0;
  const maxWorldY = allYs.length ? Math.max(...allYs) : 600;
  const span = Math.max(maxWorldX - minWorldX, maxWorldY - minWorldY);
  const gridStep = span > 2000 ? 20 : 10;

  const bounds = {
    minX: snapGrid(minWorldX - 80, gridStep),
    maxX: snapGrid(maxWorldX + 80, gridStep),
    minY: snapGrid(minWorldY - 80, gridStep),
    maxY: snapGrid(maxWorldY + 80, gridStep),
  };

  const usedH = new Set<string>();
  const usedV = new Set<string>();
  const priorSegs: Segment2D[] = [];

  for (const w of wires) {
    const fromPart = partMap.get(w.from.partInstanceId);
    const toPart = partMap.get(w.to.partInstanceId);
    const fromPin = normalizeLegacyBreadboardPinId(fromPart?.partId ?? '', w.from.pinId);
    const toPin = normalizeLegacyBreadboardPinId(toPart?.partId ?? '', w.to.pinId);
    const fromPos = pinPositions.get(`${w.from.partInstanceId}:${fromPin}`);
    const toPos = pinPositions.get(`${w.to.partInstanceId}:${toPin}`);
    if (!fromPos || !toPos) continue;

    const fanFrom = Math.max(
      0,
      (pinWireList.get(`${w.from.partInstanceId}:${w.from.pinId}`) ?? []).indexOf(w.id)
    );
    const fanTo = Math.max(
      0,
      (pinWireList.get(`${w.to.partInstanceId}:${w.to.pinId}`) ?? []).indexOf(w.id)
    );
    const stubDistFrom = (w.routeOffset ?? 0) + 14 + fanFrom * gridStep;
    const stubDistTo = (w.routeOffset ?? 0) + 14 + fanTo * gridStep;

    const vFrom = sideUnitVector(fromPos.side);
    const vTo = sideUnitVector(toPos.side);

    const startExit: Point2D = {
      x: snapGrid(fromPos.x + vFrom.x * stubDistFrom, gridStep),
      y: snapGrid(fromPos.y + vFrom.y * stubDistFrom, gridStep),
    };
    const goalEntry: Point2D = {
      x: snapGrid(toPos.x + vTo.x * stubDistTo, gridStep),
      y: snapGrid(toPos.y + vTo.y * stubDistTo, gridStep),
    };

    const gridPts = runOrthogonalAStar({
      start: startExit,
      goal: goalEntry,
      obstacles: baseObstacles,
      usedH,
      usedV,
      gridStep,
      bounds,
    });

    // Attach cleanly at the exact pin coordinates via orthogonal L-stubs if sub-grid pin offset exists
    const rawPts: Point2D[] = [{ x: fromPos.x, y: fromPos.y }];
    if (vFrom.x !== 0) {
      rawPts.push({ x: gridPts[0].x, y: fromPos.y });
    } else {
      rawPts.push({ x: fromPos.x, y: gridPts[0].y });
    }
    rawPts.push(...gridPts);
    const lastGrid = gridPts[gridPts.length - 1];
    if (vTo.x !== 0) {
      rawPts.push({ x: lastGrid.x, y: toPos.y });
    } else {
      rawPts.push({ x: toPos.x, y: lastGrid.y });
    }
    rawPts.push({ x: toPos.x, y: toPos.y });

    const pts = simplifyPolyline(rawPts);

    // Record grid edges used so subsequent wires avoid overlapping collinear runs
    for (let i = 0; i < gridPts.length - 1; i++) {
      const a = gridPts[i];
      const b = gridPts[i + 1];
      if (a.y === b.y && a.x !== b.x) {
        const minX = Math.min(a.x, b.x);
        const maxX = Math.max(a.x, b.x);
        for (let x = minX; x < maxX; x += gridStep) {
          usedH.add(edgeKeyH(a.y, x, x + gridStep));
        }
      } else if (a.x === b.x && a.y !== b.y) {
        const minY = Math.min(a.y, b.y);
        const maxY = Math.max(a.y, b.y);
        for (let y = minY; y < maxY; y += gridStep) {
          usedV.add(edgeKeyV(a.x, y, y + gridStep));
        }
      }
    }

    const { path, bridgeCount, newSegs } = polylineToSvgPath(pts, 7, priorSegs, true);
    priorSegs.push(...newSegs);

    const midpoint = computePolylineMidpoint(pts);
    const crossedObstacle = baseObstacles.some((obs) =>
      pts.some((pt, idx) => idx > 0 && idx < pts.length - 1 && pointInsideBox(pt.x, pt.y, obs))
    );

    result.set(w.id, {
      wireId: w.id,
      path,
      points: pts,
      midpoint,
      bridgeCount,
      crossedObstacle,
    });
  }

  return result;
}

/**
 * Semantic "Color by meaning" resolver: Red for power, Charcoal/Black for ground,
 * Violet/Amber/Blue/Teal for I2C/PWM/Analog/Digital signal lines.
 */
export function getSemanticWireColor(
  wire: WireInstance,
  parts: PartInstance[],
  netInfo: CircuitNetInfo | undefined,
  getDef: (partId: string) => PartDefinition | undefined
): string {
  const partMap = new Map(parts.map((p) => [p.instanceId, p]));
  const inspectPin = (ep: { partInstanceId: string; pinId: string }) => {
    const p = partMap.get(ep.partInstanceId);
    const def = p ? getDef(p.partId) : undefined;
    const pinId = normalizeLegacyBreadboardPinId(p?.partId ?? '', ep.pinId);
    const pin = def?.pins.find((candidate) => candidate.id === pinId);
    return { part: p, def, pin, pinId };
  };

  const a = inspectPin(wire.from);
  const netKeyA = `${wire.from.partInstanceId}:${a.pinId}`;
  const netId = netInfo?.pinKeyToNet[netKeyA];

  // Collect all endpoints in this wire's net so meaning carries through breadboards & jumpers
  const netEndpoints =
    netId && netInfo?.netToEndpoints[netId]
      ? netInfo.netToEndpoints[netId]
      : [wire.from, wire.to];

  if (netId === '0') {
    return '#1e293b'; // Ground black/charcoal
  }

  let hasGround = false;
  let hasPower = false;
  let hasClockOrI2c = false;
  let hasPwmOrAnalog = false;

  for (const ep of netEndpoints) {
    const info = inspectPin(ep);
    if (!info.pin) continue;
    const pid = info.pinId.toLowerCase();
    if (
      info.pin.electricalType === 'ground' ||
      pid === 'neg' ||
      pid.startsWith('gnd') ||
      pid.startsWith('tn') ||
      pid.startsWith('bn')
    ) {
      hasGround = true;
    } else if (
      info.pin.electricalType === 'power' ||
      pid === 'pos' ||
      pid === 'vcc' ||
      pid === '5v' ||
      pid === '3v3' ||
      pid === 'vin' ||
      pid.startsWith('tp') ||
      pid.startsWith('bp')
    ) {
      hasPower = true;
    } else if (
      pid.includes('sda') ||
      pid.includes('scl') ||
      pid.includes('sck') ||
      pid.includes('miso') ||
      pid.includes('mosi')
    ) {
      hasClockOrI2c = true;
    } else if (info.pin.electricalType === 'pwm' || info.pin.electricalType === 'analog') {
      hasPwmOrAnalog = true;
    }
  }

  if (hasGround && !hasPower) return '#1e293b'; // Black/charcoal for GND
  if (hasPower) return '#ef4444'; // Red for VCC/Power
  if (hasClockOrI2c) return '#8b5cf6'; // Violet for I2C/SPI
  if (hasPwmOrAnalog) return '#f59e0b'; // Amber for PWM / Analog
  return '#3b82f6'; // Blue for digital / general signals
}
