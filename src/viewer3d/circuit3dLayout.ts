import { getPartDefinition } from '@/parts/registry';
import { SimulationSnapshot } from '@/engine/types';
import {
  computeBreadboardSeatings,
  formatBreadboardHoverLabel,
  isBreadboardPartId,
  normalizeLegacyBreadboardPinId,
} from '@/parts/definitions/breadboard';
import { PartDefinition, PartInstance, WireInstance } from '@/parts/types';
import { getPinWorldPosition } from '@/utils/geometry';

/** 1 SVG canvas pixel = 0.05 Three.js world units (so 10 px grid = 0.50 units, 350 px half board = 17.5 units). */
export const SCENE_SCALE = 0.05;
/** Top deck elevation of a breadboard above the cutting mat (Y = 0). */
export const BREADBOARD_DECK_Y = 0.55;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface PinLayout3D {
  pinId: string;
  name: string;
  electricalType: string;
  worldPos: Vec3;
  isSeatedOnBreadboard: boolean;
}

export interface PartLayout3D {
  part: PartInstance;
  def: PartDefinition;
  center: Vec3;
  width3D: number;
  depth3D: number;
  baseY: number;
  rotationYRad: number;
  isSeatedOnBreadboard: boolean;
  pins: Record<string, PinLayout3D>;
}

export interface WireLayout3D {
  wire: WireInstance;
  fromPos: Vec3;
  toPos: Vec3;
  controlPoints: Vec3[];
  fromPluggedBoard: boolean;
  toPluggedBoard: boolean;
}

export interface SceneBounds3D {
  center: Vec3;
  sizeX: number;
  sizeZ: number;
  radius: number;
}

export type CameraPresetAngle = 'reset' | 'top' | 'front' | 'side';

function partPinMountHeight(def: PartDefinition, isBreadboard: boolean, isSeated: boolean): number {
  if (isBreadboard) return BREADBOARD_DECK_Y + 0.03;
  if (isSeated) return BREADBOARD_DECK_Y + 0.08;
  if (def.id === 'arduino-uno' || def.id === 'arduino-nano' || def.id === 'esp32-devkit') {
    return 0.42;
  }
  if (def.id === 'lcd-16x2' || def.id === 'lcd-16x2-i2c' || def.id === 'oled-ssd1306' || def.id === 'ultrasonic-hcsr04') {
    return 0.36;
  }
  return 0.22;
}

/**
 * Computes exact 3D placement and pin anchors for all parts & wires directly from the single 2D circuit store,
 * preserving exact relative positions, proportions, rotations, and breadboard seatings.
 */
export function buildCircuit3DLayout(
  parts: PartInstance[],
  wires: WireInstance[],
  getDef: (partId: string) => PartDefinition | undefined = getPartDefinition
): {
  partLayouts: PartLayout3D[];
  partLayoutMap: Map<string, PartLayout3D>;
  wireLayouts: WireLayout3D[];
  bounds: SceneBounds3D;
} {
  const seatings = computeBreadboardSeatings(parts, getDef);
  const seatedPartIds = new Set(seatings.map((s) => s.partInstanceId));

  const partLayouts: PartLayout3D[] = [];
  const partLayoutMap = new Map<string, PartLayout3D>();

  for (const part of parts) {
    const def = getDef(part.partId);
    if (!def) continue;

    const isBoard = isBreadboardPartId(part.partId);
    const isSeated = !isBoard && seatedPartIds.has(part.instanceId);
    const baseY = isBoard ? 0 : isSeated ? BREADBOARD_DECK_Y : 0;

    const cx2d = part.x + def.width / 2;
    const cz2d = part.y + def.height / 2;
    const width3D = Math.max(0.6, def.width * SCENE_SCALE);
    const depth3D = Math.max(0.6, def.height * SCENE_SCALE);
    // In 2D SVG +x is right and +y is down; in Three.js +x is right and +z is down (toward viewer).
    // Clockwise 2D rotation around center maps to negative Y rotation in right-handed Three.js space.
    const rotationYRad = -(part.rotation * Math.PI) / 180;
    const pinY = partPinMountHeight(def, isBoard, isSeated);

    const pins: Record<string, PinLayout3D> = {};
    for (const pin of def.pins) {
      const wp = getPinWorldPosition(part, def, pin);
      pins[pin.id] = {
        pinId: pin.id,
        name: pin.name,
        electricalType: pin.electricalType,
        worldPos: {
          x: wp.x * SCENE_SCALE,
          y: pinY,
          z: wp.y * SCENE_SCALE,
        },
        isSeatedOnBreadboard: isSeated,
      };
    }

    const layout: PartLayout3D = {
      part,
      def,
      center: {
        x: cx2d * SCENE_SCALE,
        y: baseY,
        z: cz2d * SCENE_SCALE,
      },
      width3D,
      depth3D,
      baseY,
      rotationYRad,
      isSeatedOnBreadboard: isSeated,
      pins,
    };
    partLayouts.push(layout);
    partLayoutMap.set(part.instanceId, layout);
  }

  const wireLayouts: WireLayout3D[] = [];
  wires.forEach((wire, wireIdx) => {
    const fromLayout = partLayoutMap.get(wire.from.partInstanceId);
    const toLayout = partLayoutMap.get(wire.to.partInstanceId);
    if (!fromLayout || !toLayout) return;

    const fromPinId = normalizeLegacyBreadboardPinId(fromLayout.part.partId, wire.from.pinId);
    const toPinId = normalizeLegacyBreadboardPinId(toLayout.part.partId, wire.to.pinId);

    const fromPin = fromLayout.pins[fromPinId];
    const toPin = toLayout.pins[toPinId];
    if (!fromPin || !toPin) return;

    const fromPos = { ...fromPin.worldPos };
    const toPos = { ...toPin.worldPos };
    const dx = toPos.x - fromPos.x;
    const dz = toPos.z - fromPos.z;
    const horizDist = Math.hypot(dx, dz);

    // Real jumper wires rise straight out of pin/hole sockets, arc gently over parts/boards, and drop straight in
    const peakLift = Math.min(4.8, Math.max(1.25, 0.95 + horizDist * 0.22 + (wireIdx % 4) * 0.22));
    const maxEndY = Math.max(fromPos.y, toPos.y);
    const midLiftY = maxEndY + peakLift;

    const fromPluggedBoard = isBreadboardPartId(fromLayout.part.partId);
    const toPluggedBoard = isBreadboardPartId(toLayout.part.partId);

    // Gentle sideway spread using routeOffset if user bent wire in 2D
    const offset3D = ((wire.routeOffset ?? 0) * SCENE_SCALE) * 0.35;
    const safeD = Math.max(0.01, horizDist);
    const perpX = (-dz / safeD) * offset3D;
    const perpZ = (dx / safeD) * offset3D;

    const p0: Vec3 = { ...fromPos };
    const p1: Vec3 = {
      x: fromPos.x + dx * 0.16 + perpX * 0.5,
      y: fromPos.y + Math.max(0.85, peakLift * 0.72),
      z: fromPos.z + dz * 0.16 + perpZ * 0.5,
    };
    const p2: Vec3 = {
      x: (fromPos.x + toPos.x) * 0.5 + perpX,
      y: midLiftY,
      z: (fromPos.z + toPos.z) * 0.5 + perpZ,
    };
    const p3: Vec3 = {
      x: fromPos.x + dx * 0.84 + perpX * 0.5,
      y: toPos.y + Math.max(0.85, peakLift * 0.72),
      z: fromPos.z + dz * 0.84 + perpZ * 0.5,
    };
    const p4: Vec3 = { ...toPos };

    wireLayouts.push({
      wire,
      fromPos,
      toPos,
      controlPoints: [p0, p1, p2, p3, p4],
      fromPluggedBoard,
      toPluggedBoard,
    });
  });

  // Compute scene bounding box for workbench mat & smart camera framing
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const layout of partLayouts) {
    const rot90 = layout.part.rotation === 90 || layout.part.rotation === 270;
    const halfW = (rot90 ? layout.depth3D : layout.width3D) / 2;
    const halfD = (rot90 ? layout.width3D : layout.depth3D) / 2;
    minX = Math.min(minX, layout.center.x - halfW);
    maxX = Math.max(maxX, layout.center.x + halfW);
    minZ = Math.min(minZ, layout.center.z - halfD);
    maxZ = Math.max(maxZ, layout.center.z + halfD);
  }

  if (!Number.isFinite(minX)) {
    minX = -10;
    maxX = 10;
    minZ = -7;
    maxZ = 7;
  }

  const centerX = (minX + maxX) / 2;
  const centerZ = (minZ + maxZ) / 2;
  const sizeX = Math.max(16, maxX - minX + 12);
  const sizeZ = Math.max(12, maxZ - minZ + 10);
  const radius = Math.max(10, Math.hypot(maxX - minX, maxZ - minZ) * 0.65);

  return {
    partLayouts,
    partLayoutMap,
    wireLayouts,
    bounds: {
      center: { x: centerX, y: 0.4, z: centerZ },
      sizeX,
      sizeZ,
      radius,
    },
  };
}

/**
 * Computes clean camera target & position for preset angles (`reset`, `top`, `front`, `side`).
 */
export function computeCameraPreset3D(
  preset: CameraPresetAngle,
  bounds: SceneBounds3D
): { position: Vec3; target: Vec3 } {
  const { center, radius } = bounds;
  const dist = Math.max(16, radius * 1.48);

  switch (preset) {
    case 'top':
      return {
        position: { x: center.x, y: dist * 1.25, z: center.z + 0.01 },
        target: { x: center.x, y: 0.35, z: center.z },
      };
    case 'front':
      return {
        position: { x: center.x, y: dist * 0.56, z: center.z + dist * 0.92 },
        target: { x: center.x, y: 0.5, z: center.z },
      };
    case 'side':
      return {
        position: { x: center.x + dist * 0.95, y: dist * 0.52, z: center.z + dist * 0.12 },
        target: { x: center.x, y: 0.5, z: center.z },
      };
    case 'reset':
    default:
      return {
        position: { x: center.x + dist * 0.45, y: dist * 0.78, z: center.z + dist * 0.84 },
        target: { x: center.x, y: 0.45, z: center.z },
      };
  }
}

/**
 * Finds the nearest physical breadboard hole to a world-space (x, z) hit on the board's top deck.
 * Works cleanly for any board rotation (0/90/180/270) with zero extra picking meshes.
 */
export function findNearestBreadboardHole3D(
  layout: PartLayout3D,
  worldX: number,
  worldZ: number,
  maxPxDist = 4.6
): PinLayout3D | null {
  if (!isBreadboardPartId(layout.part.partId)) return null;
  const maxWorldDistSq = (maxPxDist * SCENE_SCALE) ** 2;
  let best: PinLayout3D | null = null;
  let bestDistSq = maxWorldDistSq;

  for (const pin of Object.values(layout.pins)) {
    const dx = worldX - pin.worldPos.x;
    const dz = worldZ - pin.worldPos.z;
    const distSq = dx * dx + dz * dz;
    if (distSq <= bestDistSq) {
      bestDistSq = distSq;
      best = pin;
    }
  }
  return best;
}

/**
 * Resolves live node voltage, pin current, and net ID for any component pin or breadboard hole.
 */
export function resolvePinLiveTelemetry3D(
  snapshot: SimulationSnapshot | null | undefined,
  partInstanceId: string,
  pinId: string,
  partId?: string
): { voltage: number; current: number; netId: string | null } {
  const normPinId = partId ? normalizeLegacyBreadboardPinId(partId, pinId) : pinId;
  const netId = snapshot?.netInfo?.pinKeyToNet[`${partInstanceId}:${normPinId}`] ?? null;
  const partState = snapshot?.partStates[partInstanceId];
  const voltage =
    partState?.pinVoltages[normPinId] !== undefined
      ? partState.pinVoltages[normPinId]
      : netId !== null && snapshot?.nodeVoltages[netId] !== undefined
      ? snapshot.nodeVoltages[netId]
      : 0;
  const current = partState?.pinCurrents[normPinId] ?? 0;
  return { voltage, current, netId };
}

/**
 * Builds human-friendly name, endpoint summary, and live voltage/current readout for a 3D jumper wire.
 */
export function describeWireInspection3D(
  wire: WireInstance,
  parts: PartInstance[],
  snapshot: SimulationSnapshot | null | undefined,
  getDef: (partId: string) => PartDefinition | undefined = getPartDefinition
): { name: string; endpoints: string; voltage: number; current: number; netId: string | null } {
  const partMap = new Map(parts.map((p) => [p.instanceId, p]));
  const formatEndpoint = (ep: { partInstanceId: string; pinId: string }): string => {
    const part = partMap.get(ep.partInstanceId);
    const def = part ? getDef(part.partId) : undefined;
    if (!part) return ep.pinId;
    if (isBreadboardPartId(part.partId)) {
      return `${def?.name ?? 'Breadboard'} (${formatBreadboardHoverLabel(part, ep.pinId)})`;
    }
    const normPinId = normalizeLegacyBreadboardPinId(part.partId, ep.pinId);
    const pinDef = def?.pins.find((p) => p.id === normPinId);
    return `${def?.name ?? part.partId} (${pinDef?.name ?? normPinId})`;
  };

  const fromPart = partMap.get(wire.from.partInstanceId);
  const fromTel = resolvePinLiveTelemetry3D(
    snapshot,
    wire.from.partInstanceId,
    wire.from.pinId,
    fromPart?.partId
  );
  const metrics = snapshot?.wireMetrics[wire.id];

  return {
    name: wire.label?.trim() ? wire.label.trim() : 'Jumper Wire',
    endpoints: `${formatEndpoint(wire.from)} → ${formatEndpoint(wire.to)}`,
    voltage: metrics?.voltage ?? fromTel.voltage,
    current: metrics?.current ?? 0,
    netId: fromTel.netId,
  };
}
