import { PartDefinition, PartInstance, PinDefinition, PinSide } from '@/parts/types';

export const GRID_SIZE = 10;

export function snapToGrid(value: number, enabled = true, gridSize = GRID_SIZE): number {
  if (!enabled) return value;
  return Math.round(value / gridSize) * gridSize;
}

const SIDE_ORDER: PinSide[] = ['top', 'right', 'bottom', 'left'];

export function rotateSide(side: PinSide, rotation: 0 | 90 | 180 | 270): PinSide {
  const steps = rotation / 90;
  const idx = SIDE_ORDER.indexOf(side);
  return SIDE_ORDER[(idx + steps) % 4];
}

export interface WorldPinPosition {
  x: number;
  y: number;
  side: PinSide;
}

/**
 * Computes a pin's absolute SVG world position and exit direction
 * when the part is rotated around its center (width/2, height/2).
 */
export function getPinWorldPosition(
  instance: PartInstance,
  def: PartDefinition,
  pin: PinDefinition
): WorldPinPosition {
  const cx = def.width / 2;
  const cy = def.height / 2;
  const dx = pin.x - cx;
  const dy = pin.y - cy;

  let rx = dx;
  let ry = dy;
  switch (instance.rotation) {
    case 90:
      rx = -dy;
      ry = dx;
      break;
    case 180:
      rx = -dx;
      ry = -dy;
      break;
    case 270:
      rx = dy;
      ry = -dx;
      break;
    default:
      break;
  }

  return {
    x: instance.x + cx + rx,
    y: instance.y + cy + ry,
    side: rotateSide(pin.side, instance.rotation),
  };
}

function sideVector(side: PinSide): { vx: number; vy: number } {
  switch (side) {
    case 'left':
      return { vx: -1, vy: 0 };
    case 'right':
      return { vx: 1, vy: 0 };
    case 'top':
      return { vx: 0, vy: -1 };
    case 'bottom':
      return { vx: 0, vy: 1 };
  }
}

/**
 * Generates a smooth cubic Bezier path between two pins, exiting cleanly along each pin's side.
 */
export function buildWirePath(
  from: WorldPinPosition,
  to: { x: number; y: number; side?: PinSide },
  options?: { isBreadboardJumper?: boolean; routeOffset?: number }
): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  const off = options?.routeOffset ?? 0;
  const safeDist = Math.max(1, dist);
  const perpX = (-dy / safeDist) * off;
  const perpY = (dx / safeDist) * off;

  if (options?.isBreadboardJumper) {
    // Jumper wires touching breadboard holes form crisp physical arcs above the board surface
    if (Math.abs(dx) >= 14) {
      const archDir = from.side === 'bottom' && to.side === 'bottom' ? 1 : -1;
      const arc = Math.min(72, Math.max(22, dist * 0.32)) + off * 0.45 * archDir;
      return `M ${from.x} ${from.y} C ${from.x + perpX * 0.25} ${
        from.y + archDir * arc + perpY * 0.25
      }, ${to.x + perpX * 0.25} ${to.y + archDir * arc + perpY * 0.25}, ${to.x} ${to.y}`;
    }
    const bow = Math.min(34, Math.max(16, dist * 0.48)) + off * 0.5;
    return `M ${from.x} ${from.y} C ${from.x - bow} ${from.y}, ${to.x - bow} ${to.y}, ${to.x} ${
      to.y
    }`;
  }

  const handle = Math.min(130, Math.max(32, dist * 0.42));

  const v1 = sideVector(from.side);
  const c1x = from.x + v1.vx * handle + perpX;
  const c1y = from.y + v1.vy * handle + perpY;

  const v2 = to.side
    ? sideVector(to.side)
    : { vx: Math.sign(from.x - to.x) || 0, vy: Math.sign(from.y - to.y) || 0 };
  const c2x = to.x + v2.vx * handle + perpX;
  const c2y = to.y + v2.vy * handle + perpY;

  return `M ${from.x} ${from.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${to.x} ${to.y}`;
}
