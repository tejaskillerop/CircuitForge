import React from 'react';
import { PartDefinition, PartInstance, PinDefinition } from '../types';
import { getPinWorldPosition } from '@/utils/geometry';

export type BreadboardVariant = 'half' | 'full';

export interface BreadboardProps extends Record<string, unknown> {
  splitRails?: boolean;
}

const TOP_ROWS = ['a', 'b', 'c', 'd', 'e'] as const;
const BOT_ROWS = ['f', 'g', 'h', 'i', 'j'] as const;
const RAIL_ROWS = [
  { prefix: 'tp', y: 20, label: 'top + rail', polarity: '+', electricalType: 'power' as const, side: 'top' as const },
  { prefix: 'tn', y: 30, label: 'top - rail', polarity: '-', electricalType: 'ground' as const, side: 'top' as const },
  { prefix: 'bp', y: 200, label: 'bottom + rail', polarity: '+', electricalType: 'power' as const, side: 'bottom' as const },
  { prefix: 'bn', y: 210, label: 'bottom - rail', polarity: '-', electricalType: 'ground' as const, side: 'bottom' as const },
];

export function isBreadboardPartId(partId: string): boolean {
  return partId === 'breadboard' || partId === 'breadboard-full';
}

/**
 * Maps legacy 6-column breadboard pin IDs (tp1..tp6, tn1..tn6, c1a..c6d) from saved v1 projects
 * onto equivalent tie points on the real 30-column / 63-column breadboards.
 */
export function normalizeLegacyBreadboardPinId(partId: string, pinId: string): string {
  if (!isBreadboardPartId(partId)) return pinId;
  const colMatch = /^c([1-6])([abcd])$/.exec(pinId);
  if (colMatch) {
    const col = colMatch[1];
    const rowLetter = colMatch[2];
    const mappedRow =
      rowLetter === 'a' ? 'd' : rowLetter === 'b' ? 'e' : rowLetter === 'c' ? 'f' : 'g';
    return `${mappedRow}${col}`;
  }
  return pinId;
}

function getRailHoleX(variant: BreadboardVariant, indexZeroBased: number): number {
  if (variant === 'half') {
    const g = Math.floor(indexZeroBased / 5);
    const k = indexZeroBased % 5;
    return 35 + (g * 6 + k) * 10;
  }
  if (indexZeroBased < 25) {
    const g = Math.floor(indexZeroBased / 5);
    const k = indexZeroBased % 5;
    return 40 + (g * 6 + k) * 10;
  }
  const rightIdx = indexZeroBased - 25;
  const g = Math.floor(rightIdx / 5);
  const k = rightIdx % 5;
  return 360 + (g * 6 + k) * 10;
}

function buildBreadboardPins(variant: BreadboardVariant): PinDefinition[] {
  const cols = variant === 'half' ? 30 : 63;
  const railHoles = variant === 'half' ? 25 : 50;
  const pins: PinDefinition[] = [];

  for (const rail of RAIL_ROWS) {
    for (let i = 1; i <= railHoles; i++) {
      const x = getRailHoleX(variant, i - 1);
      pins.push({
        id: `${rail.prefix}${i}`,
        name: rail.label,
        shortLabel: `${rail.prefix === 'tp' || rail.prefix === 'tn' ? 'T' : 'B'}${rail.polarity}${i}`,
        x,
        y: rail.y,
        side: rail.side,
        electricalType: rail.electricalType,
        optional: true,
      });
    }
  }

  for (let col = 1; col <= cols; col++) {
    const x = 30 + (col - 1) * 10;
    TOP_ROWS.forEach((row, rIdx) => {
      const id = `${row}${col}`;
      pins.push({
        id,
        name: id,
        shortLabel: id,
        x,
        y: 60 + rIdx * 10,
        side: 'top',
        electricalType: 'passive',
        optional: true,
      });
    });
    BOT_ROWS.forEach((row, rIdx) => {
      const id = `${row}${col}`;
      pins.push({
        id,
        name: id,
        shortLabel: id,
        x,
        y: 130 + rIdx * 10,
        side: 'bottom',
        electricalType: 'passive',
        optional: true,
      });
    });
  }

  return pins;
}

/**
 * Returns the internal electrical bus ID for a breadboard hole.
 * - Columns a..e share one strip (`col_<c>_top`), isolated across center gap from f..j (`col_<c>_bot`).
 * - Rails run horizontally; on the 830-pt full board, `splitRails: true` splits holes 1..25 and 26..50.
 */
export function getBreadboardBusId(
  partId: string,
  pinId: string,
  props?: Record<string, unknown>
): string | null {
  if (!isBreadboardPartId(partId)) return null;
  const normalized = normalizeLegacyBreadboardPinId(partId, pinId);

  const termMatch = /^([a-j])(\d+)$/.exec(normalized);
  if (termMatch) {
    const row = termMatch[1];
    const col = Number(termMatch[2]);
    const half = row <= 'e' ? 'top' : 'bot';
    return `col_${col}_${half}`;
  }

  const railMatch = /^(tp|tn|bp|bn)(\d+)$/.exec(normalized);
  if (railMatch) {
    const prefix = railMatch[1];
    const idx = Number(railMatch[2]);
    if (partId === 'breadboard-full' && Boolean(props?.splitRails)) {
      const side = idx <= 25 ? 'L' : 'R';
      return `rail_${prefix}_${side}`;
    }
    return `rail_${prefix}`;
  }

  return null;
}

export function getAllBreadboardBusGroups(
  part: PartInstance
): Array<{ busId: string; pinIds: string[] }> {
  const variant: BreadboardVariant = part.partId === 'breadboard-full' ? 'full' : 'half';
  const cols = variant === 'half' ? 30 : 63;
  const railHoles = variant === 'half' ? 25 : 50;
  const split = variant === 'full' && Boolean(part.props?.splitRails);

  const groups: Array<{ busId: string; pinIds: string[] }> = [];

  for (const rail of RAIL_ROWS) {
    if (split) {
      const leftIds: string[] = [];
      const rightIds: string[] = [];
      for (let i = 1; i <= 25; i++) leftIds.push(`${rail.prefix}${i}`);
      for (let i = 26; i <= railHoles; i++) rightIds.push(`${rail.prefix}${i}`);
      groups.push({ busId: `rail_${rail.prefix}_L`, pinIds: leftIds });
      groups.push({ busId: `rail_${rail.prefix}_R`, pinIds: rightIds });
    } else {
      const allIds: string[] = [];
      for (let i = 1; i <= railHoles; i++) allIds.push(`${rail.prefix}${i}`);
      groups.push({ busId: `rail_${rail.prefix}`, pinIds: allIds });
    }
  }

  for (let col = 1; col <= cols; col++) {
    groups.push({
      busId: `col_${col}_top`,
      pinIds: TOP_ROWS.map((r) => `${r}${col}`),
    });
    groups.push({
      busId: `col_${col}_bot`,
      pinIds: BOT_ROWS.map((r) => `${r}${col}`),
    });
  }

  return groups;
}

export function getBreadboardBusHoles(part: PartInstance, pinId: string): string[] {
  const targetBus = getBreadboardBusId(part.partId, pinId, part.props);
  if (!targetBus) return [];
  const groups = getAllBreadboardBusGroups(part);
  return groups.find((g) => g.busId === targetBus)?.pinIds ?? [];
}

export interface BreadboardHoleSeating {
  partInstanceId: string;
  pinId: string;
  pinWorldX: number;
  pinWorldY: number;
  boardInstanceId: string;
  holeId: string;
  holeWorldX: number;
  holeWorldY: number;
}

const NON_PLUGGABLE_IDS = new Set([
  'breadboard',
  'breadboard-full',
  'arduino-uno',
  'battery',
  'usb-power',
  'ground',
  'dc-motor',
  'servo',
]);

export function isBreadboardPluggablePart(partId: string): boolean {
  return !NON_PLUGGABLE_IDS.has(partId);
}

/**
 * Computes which component pins are physically seated inside breadboard holes based on world positions.
 */
export function computeBreadboardSeatings(
  parts: PartInstance[],
  getDef: (partId: string) => PartDefinition | undefined
): BreadboardHoleSeating[] {
  const boards = parts
    .filter((p) => isBreadboardPartId(p.partId))
    .map((board) => {
      const def = getDef(board.partId);
      if (!def) return null;
      const holeWorld = def.pins.map((pin) => {
        const pos = getPinWorldPosition(board, def, pin);
        return { id: pin.id, x: pos.x, y: pos.y };
      });
      const xs = holeWorld.map((h) => h.x);
      const ys = holeWorld.map((h) => h.y);
      return {
        board,
        holes: holeWorld,
        minX: Math.min(...xs) - 7,
        maxX: Math.max(...xs) + 7,
        minY: Math.min(...ys) - 7,
        maxY: Math.max(...ys) + 7,
      };
    })
    .filter((b): b is NonNullable<typeof b> => b !== null);

  if (boards.length === 0) return [];

  const seatings: BreadboardHoleSeating[] = [];
  const occupiedHoleKeys = new Set<string>();

  for (const part of parts) {
    if (!isBreadboardPluggablePart(part.partId)) continue;
    const def = getDef(part.partId);
    if (!def) continue;

    for (const pin of def.pins) {
      const pinPos = getPinWorldPosition(part, def, pin);
      let bestMatch: {
        boardInstanceId: string;
        holeId: string;
        holeX: number;
        holeY: number;
        distSq: number;
      } | null = null;

      for (const b of boards) {
        if (
          pinPos.x < b.minX ||
          pinPos.x > b.maxX ||
          pinPos.y < b.minY ||
          pinPos.y > b.maxY
        ) {
          continue;
        }
        for (const hole of b.holes) {
          const dx = Math.abs(pinPos.x - hole.x);
          const dy = Math.abs(pinPos.y - hole.y);
          if (dx <= 4.2 && dy <= 4.2) {
            const distSq = dx * dx + dy * dy;
            if (distSq > 4.2 * 4.2) continue;
            const occKey = `${b.board.instanceId}:${hole.id}`;
            if (occupiedHoleKeys.has(occKey)) continue;
            if (!bestMatch || distSq < bestMatch.distSq) {
              bestMatch = {
                boardInstanceId: b.board.instanceId,
                holeId: hole.id,
                holeX: hole.x,
                holeY: hole.y,
                distSq,
              };
            }
          }
        }
      }

      if (bestMatch) {
        occupiedHoleKeys.add(`${bestMatch.boardInstanceId}:${bestMatch.holeId}`);
        seatings.push({
          partInstanceId: part.instanceId,
          pinId: pin.id,
          pinWorldX: pinPos.x,
          pinWorldY: pinPos.y,
          boardInstanceId: bestMatch.boardInstanceId,
          holeId: bestMatch.holeId,
          holeWorldX: bestMatch.holeX,
          holeWorldY: bestMatch.holeY,
        });
      }
    }
  }

  return seatings;
}

/**
 * When dragging a pluggable component near a breadboard, computes an exact (x, y)
 * so its anchor pin aligns dead-center over the closest breadboard hole.
 */
export function findBreadboardSnapPosition(
  part: PartInstance,
  candidateX: number,
  candidateY: number,
  def: PartDefinition,
  allParts: PartInstance[],
  getDef: (partId: string) => PartDefinition | undefined,
  maxDist = 11
): { x: number; y: number } | null {
  if (!isBreadboardPluggablePart(part.partId) || def.pins.length === 0) return null;
  const candidatePart: PartInstance = { ...part, x: candidateX, y: candidateY };
  const anchorPin = def.pins[0];
  const anchorWorld = getPinWorldPosition(candidatePart, def, anchorPin);

  let best: { dx: number; dy: number; distSq: number } | null = null;
  for (const board of allParts) {
    if (!isBreadboardPartId(board.partId)) continue;
    const bDef = getDef(board.partId);
    if (!bDef) continue;
    for (const hole of bDef.pins) {
      const hWorld = getPinWorldPosition(board, bDef, hole);
      const dx = hWorld.x - anchorWorld.x;
      const dy = hWorld.y - anchorWorld.y;
      if (Math.abs(dx) <= maxDist && Math.abs(dy) <= maxDist) {
        const distSq = dx * dx + dy * dy;
        if (!best || distSq < best.distSq) {
          best = { dx, dy, distSq };
        }
      }
    }
  }

  if (!best) return null;
  return {
    x: candidateX + best.dx,
    y: candidateY + best.dy,
  };
}

/**
 * Formats a concise, friendly label for breadboard holes such as "a12" or "top + rail".
 */
export function formatBreadboardHoleLabel(
  part: PartInstance,
  pinId: string,
  includeSideHalf = false
): string {
  const normalized = normalizeLegacyBreadboardPinId(part.partId, pinId);
  const railMatch = /^(tp|tn|bp|bn)(\d+)$/.exec(normalized);
  if (railMatch) {
    const base =
      railMatch[1] === 'tp'
        ? 'top + rail'
        : railMatch[1] === 'tn'
        ? 'top - rail'
        : railMatch[1] === 'bp'
        ? 'bottom + rail'
        : 'bottom - rail';
    if (includeSideHalf && part.partId === 'breadboard-full' && Boolean(part.props?.splitRails)) {
      const idx = Number(railMatch[2]);
      return `${base} (${idx <= 25 ? 'left' : 'right'})`;
    }
    return base;
  }
  return normalized;
}

/**
 * Formats a concise tooltip hover label such as "top − rail, hole 5" or "a12".
 */
export function formatBreadboardHoverLabel(part: PartInstance, pinId: string): string {
  const normalized = normalizeLegacyBreadboardPinId(part.partId, pinId);
  const railMatch = /^(tp|tn|bp|bn)(\d+)$/.exec(normalized);
  if (railMatch) {
    const idx = Number(railMatch[2]);
    const base =
      railMatch[1] === 'tp'
        ? 'top + rail'
        : railMatch[1] === 'tn'
        ? 'top − rail'
        : railMatch[1] === 'bp'
        ? 'bottom + rail'
        : 'bottom − rail';
    if (part.partId === 'breadboard-full' && Boolean(part.props?.splitRails)) {
      return `${base}, hole ${idx} (${idx <= 25 ? 'L' : 'R'})`;
    }
    return `${base}, hole ${idx}`;
  }
  return normalized;
}

const HALF_PINS = buildBreadboardPins('half');
const FULL_PINS = buildBreadboardPins('full');

const BreadboardGraphic: React.FC<{
  variant: BreadboardVariant;
  splitRails: boolean;
}> = React.memo(({ variant, splitRails }) => {
  const width = variant === 'half' ? 350 : 680;
  const height = 230;
  const cols = variant === 'half' ? 30 : 63;
  const pins = variant === 'half' ? HALF_PINS : FULL_PINS;

  const colTicks: number[] = [1];
  for (let c = 5; c <= cols; c += 5) colTicks.push(c);

  const railStripeStart = variant === 'half' ? 28 : 33;
  const railStripeEnd = variant === 'half' ? 322 : 647;
  const midX = 340;

  return (
    <g>
      {/* Tactile dark-edged matte ivory ABS breadboard shell */}
      <rect
        x="2"
        y="2"
        width={width - 4}
        height={height - 4}
        rx="10"
        fill="#eaecf0"
        stroke="#0b0e14"
        strokeWidth="2.4"
      />
      {/* Chamfered inner deck & screw/mounting tabs */}
      <rect
        x="7"
        y="7"
        width={width - 14}
        height={height - 14}
        rx="6"
        fill="#f3f4f6"
        stroke="#cbd5e1"
        strokeWidth="1"
      />

      {/* Side snap dovetail notches (authentic MB-102 look) */}
      <rect x="0" y="54" width="4" height="14" rx="1" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1.2" />
      <rect x="0" y="162" width="4" height="14" rx="1" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1.2" />
      <rect x={width - 4} y="54" width="4" height="14" rx="1" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1.2" />
      <rect x={width - 4} y="162" width="4" height="14" rx="1" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1.2" />

      {/* Top Power Rail Stripes (+ Red / - Blue) */}
      {splitRails && variant === 'full' ? (
        <>
          <line x1={railStripeStart} y1="12" x2={midX - 18} y2="12" stroke="#dc2626" strokeWidth="2.2" strokeLinecap="round" />
          <line x1={midX + 18} y1="12" x2={railStripeEnd} y2="12" stroke="#dc2626" strokeWidth="2.2" strokeLinecap="round" />
          <line x1={railStripeStart} y1="38" x2={midX - 18} y2="38" stroke="#2563eb" strokeWidth="2.2" strokeLinecap="round" />
          <line x1={midX + 18} y1="38" x2={railStripeEnd} y2="38" stroke="#2563eb" strokeWidth="2.2" strokeLinecap="round" />
          {/* Bottom stripes split */}
          <line x1={railStripeStart} y1="192" x2={midX - 18} y2="192" stroke="#dc2626" strokeWidth="2.2" strokeLinecap="round" />
          <line x1={midX + 18} y1="192" x2={railStripeEnd} y2="192" stroke="#dc2626" strokeWidth="2.2" strokeLinecap="round" />
          <line x1={railStripeStart} y1="218" x2={midX - 18} y2="218" stroke="#2563eb" strokeWidth="2.2" strokeLinecap="round" />
          <line x1={midX + 18} y1="218" x2={railStripeEnd} y2="218" stroke="#2563eb" strokeWidth="2.2" strokeLinecap="round" />
          {/* Split indicators */}
          <text x={midX} y="15" textAnchor="middle" fill="#64748b" fontSize="5.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            SPLIT
          </text>
          <text x={midX} y="220" textAnchor="middle" fill="#64748b" fontSize="5.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            SPLIT
          </text>
        </>
      ) : (
        <>
          <line x1={railStripeStart} y1="12" x2={railStripeEnd} y2="12" stroke="#dc2626" strokeWidth="2.2" strokeLinecap="round" />
          <line x1={railStripeStart} y1="38" x2={railStripeEnd} y2="38" stroke="#2563eb" strokeWidth="2.2" strokeLinecap="round" />
          <line x1={railStripeStart} y1="192" x2={railStripeEnd} y2="192" stroke="#dc2626" strokeWidth="2.2" strokeLinecap="round" />
          <line x1={railStripeStart} y1="218" x2={railStripeEnd} y2="218" stroke="#2563eb" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {/* Rail Polarity Silkscreen Signs */}
      <text x="16" y="23" textAnchor="middle" fill="#dc2626" fontSize="9.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">+</text>
      <text x="16" y="33" textAnchor="middle" fill="#2563eb" fontSize="10" fontWeight="800" fontFamily="JetBrains Mono, monospace">-</text>
      <text x={width - 16} y="23" textAnchor="middle" fill="#dc2626" fontSize="9.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">+</text>
      <text x={width - 16} y="33" textAnchor="middle" fill="#2563eb" fontSize="10" fontWeight="800" fontFamily="JetBrains Mono, monospace">-</text>

      <text x="16" y="203" textAnchor="middle" fill="#dc2626" fontSize="9.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">+</text>
      <text x="16" y="213" textAnchor="middle" fill="#2563eb" fontSize="10" fontWeight="800" fontFamily="JetBrains Mono, monospace">-</text>
      <text x={width - 16} y="203" textAnchor="middle" fill="#dc2626" fontSize="9.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">+</text>
      <text x={width - 16} y="213" textAnchor="middle" fill="#2563eb" fontSize="10" fontWeight="800" fontFamily="JetBrains Mono, monospace">-</text>

      {/* Groove dividers separating power rails from main tie strips */}
      <line x1="12" y1="44" x2={width - 12} y2="44" stroke="#cbd5e1" strokeWidth="1" />
      <line x1="12" y1="185" x2={width - 12} y2="185" stroke="#cbd5e1" strokeWidth="1" />

      {/* Center DIP Channel Ravine (0.3" spacing between e and f) */}
      <rect
        x="12"
        y="109"
        width={width - 24}
        height="12"
        rx="3"
        fill="#d1d5db"
        stroke="#9ca3af"
        strokeWidth="0.9"
      />
      <rect x="14" y="111" width={width - 28} height="8" rx="2" fill="#e2e8f0" opacity="0.65" />

      {/* Row labels (a..e, f..j) on Left & Right edges */}
      {TOP_ROWS.map((row, rIdx) => {
        const y = 62.3 + rIdx * 10;
        return (
          <g key={row}>
            <text x="16" y={y} textAnchor="middle" fill="#475569" fontSize="6.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              {row}
            </text>
            <text x={width - 16} y={y} textAnchor="middle" fill="#475569" fontSize="6.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              {row}
            </text>
          </g>
        );
      })}
      {BOT_ROWS.map((row, rIdx) => {
        const y = 132.3 + rIdx * 10;
        return (
          <g key={row}>
            <text x="16" y={y} textAnchor="middle" fill="#475569" fontSize="6.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              {row}
            </text>
            <text x={width - 16} y={y} textAnchor="middle" fill="#475569" fontSize="6.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              {row}
            </text>
          </g>
        );
      })}

      {/* Column Numbers (1, 5, 10, 15, ...) along Top & Bottom margins */}
      {colTicks.map((col) => {
        const x = 30 + (col - 1) * 10;
        return (
          <g key={col}>
            <text x={x} y="53" textAnchor="middle" fill="#64748b" fontSize="5.8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              {col}
            </text>
            <text x={x} y="180" textAnchor="middle" fill="#64748b" fontSize="5.8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              {col}
            </text>
          </g>
        );
      })}

      {/* Physical Recessed Square Tie-Point Sockets with inner contact glint */}
      {pins.map((pin) => (
        <g key={pin.id}>
          <rect
            x={pin.x - 2.9}
            y={pin.y - 2.9}
            width="5.8"
            height="5.8"
            rx="1.1"
            fill="#1e293b"
            stroke="#94a3b8"
            strokeWidth="0.65"
          />
          <rect
            x={pin.x - 1.2}
            y={pin.y - 1.2}
            width="2.4"
            height="2.4"
            rx="0.5"
            fill="#475569"
          />
        </g>
      ))}

      {/* Compact Board Label */}
      <text
        x={width / 2}
        y="117"
        textAnchor="middle"
        fill="#64748b"
        fontSize="5.5"
        fontWeight="700"
        letterSpacing="0.8"
        fontFamily="JetBrains Mono, monospace"
      >
        {variant === 'half' ? '400 TIE-POINTS · MB-400' : '830 TIE-POINTS · MB-102'}
      </text>
    </g>
  );
});

BreadboardGraphic.displayName = 'BreadboardGraphic';

function createBreadboardDefinition(variant: BreadboardVariant): PartDefinition<BreadboardProps> {
  const isFull = variant === 'full';
  const pins = isFull ? FULL_PINS : HALF_PINS;

  return {
    id: isFull ? 'breadboard-full' : 'breadboard',
    name: isFull ? 'Breadboard (830-pt Full)' : 'Breadboard (400-pt Half)',
    category: 'power',
    description: isFull
      ? 'Full-size 830-tie-point solderless breadboard (cols 1–63, rows a–e / f–j, top & bottom 50-hole power rails with optional mid-rail split).'
      : 'Half-size 400-tie-point solderless breadboard (cols 1–30, rows a–e / f–j across center DIP gap, top & bottom 25-hole + / - power rails).',
    pinoutNote: isFull
      ? 'MB-102 Full 830-Tie-Point Breadboard: 63 columns × (a–e | gap | f–j) + top & bottom 50-hole + / - rails. Within each column, a–e are tied and f–j are tied. Enable "Split Power Rails" in Inspector to separate left/right 25-hole rail halves.'
      : '400-Tie-Point Half Breadboard: 30 columns × (a–e | gap | f–j) + top & bottom 25-hole + / - power rails. Within each column, a–e are connected and f–j are connected, isolated across the center gap.',
    tags: [
      'breadboard',
      'protoboard',
      'rail',
      'bus',
      'solderless',
      isFull ? '830' : '400',
      isFull ? 'mb-102' : 'half',
    ],
    width: isFull ? 680 : 350,
    height: 230,
    defaultProps: isFull ? { splitRails: false } : {},
    propertySchema: isFull
      ? [
          {
            key: 'splitRails',
            label: 'Split Power Rails in Middle (Left 1–25 / Right 26–50)',
            type: 'boolean',
          },
        ]
      : [],
    pins,
    model3d: { kind: isFull ? 'breadboard-full' : 'breadboard' },
    bomSpec: () => ({
      partName: isFull
        ? '830-Point Solderless Breadboard (Full)'
        : '400-Point Solderless Breadboard (Half)',
      partNumber: isFull ? 'MB-102 (830-pt)' : 'MB-400 (400-pt)',
      valueLabel: '2.54mm DIP Pitch',
      category: 'Power',
      approxCostUsd: isFull ? 5.5 : 3.5,
    }),
    // Breadboard internal bus ties are merged natively in src/engine/netlist.ts for zero-drop O(1) simulation
    getElectricalElements: () => [],
    getLiveReading: (runtime) => ({
      label: `Top + ${(runtime.pinVoltages.tp1 ?? 0).toFixed(2)} V`,
      status: 'normal',
    }),
    renderSvg: ({ instance }) => (
      <BreadboardGraphic
        variant={variant}
        splitRails={isFull && Boolean(instance.props?.splitRails)}
      />
    ),
  };
}

export const breadboardPart = createBreadboardDefinition('half');
export const fullBreadboardPart = createBreadboardDefinition('full');
