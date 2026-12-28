import { PartDefinition, PartInstance, WireInstance } from '@/parts/types';
import { ViewportState } from '@/state/useCircuitStore';

export interface WorldBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function computeVisibleWorldBounds(
  viewport: ViewportState,
  canvasWidthPx: number,
  canvasHeightPx: number,
  padScreenPx = 180
): WorldBounds {
  const safeZoom = Math.max(0.1, viewport.zoom);
  const padWorld = padScreenPx / safeZoom;
  return {
    minX: (0 - viewport.x) / safeZoom - padWorld,
    minY: (0 - viewport.y) / safeZoom - padWorld,
    maxX: (canvasWidthPx - viewport.x) / safeZoom + padWorld,
    maxY: (canvasHeightPx - viewport.y) / safeZoom + padWorld,
  };
}

export function isPartInViewport(
  part: PartInstance,
  def: PartDefinition,
  bounds: WorldBounds
): boolean {
  const swapped = part.rotation === 90 || part.rotation === 270;
  const cx = part.x + def.width / 2;
  const cy = part.y + def.height / 2;
  const halfW = (swapped ? def.height : def.width) / 2;
  const halfH = (swapped ? def.width : def.height) / 2;
  return !(
    cx + halfW < bounds.minX ||
    cx - halfW > bounds.maxX ||
    cy + halfH < bounds.minY ||
    cy - halfH > bounds.maxY
  );
}

export function isWireInViewport(
  fromPos: { x: number; y: number },
  toPos: { x: number; y: number },
  bounds: WorldBounds,
  detourPadWorld = 96
): boolean {
  const minX = Math.min(fromPos.x, toPos.x) - detourPadWorld;
  const maxX = Math.max(fromPos.x, toPos.x) + detourPadWorld;
  const minY = Math.min(fromPos.y, toPos.y) - detourPadWorld;
  const maxY = Math.max(fromPos.y, toPos.y) + detourPadWorld;
  return !(
    maxX < bounds.minX ||
    minX > bounds.maxX ||
    maxY < bounds.minY ||
    minY > bounds.maxY
  );
}

export function cullVisibleWires(
  wires: WireInstance[],
  pinPositions: Map<string, { x: number; y: number }>,
  bounds: WorldBounds,
  normalizePin: (partInstanceId: string, pinId: string) => string
): WireInstance[] {
  const visible: WireInstance[] = [];
  for (const w of wires) {
    const fKey = `${w.from.partInstanceId}:${normalizePin(w.from.partInstanceId, w.from.pinId)}`;
    const tKey = `${w.to.partInstanceId}:${normalizePin(w.to.partInstanceId, w.to.pinId)}`;
    const fromPos = pinPositions.get(fKey);
    const toPos = pinPositions.get(tKey);
    if (!fromPos || !toPos) continue;
    if (isWireInViewport(fromPos, toPos, bounds)) {
      visible.push(w);
    }
  }
  return visible;
}
