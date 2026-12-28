import React from 'react';
import { PartDefinition, PartInstance, PartRuntimeState, PinDefinition, WireEndpoint, WireInstance } from '@/parts/types';

interface BreadboardBodyProps {
  part: PartInstance;
  def: PartDefinition;
  isSelected: boolean;
  isRunning: boolean;
  isDarkTheme: boolean;
  runtime: PartRuntimeState;
}

const MemoizedBreadboardBody = React.memo<BreadboardBodyProps>(
  ({ part, def, isSelected, isRunning, isDarkTheme, runtime }) => (
    <>
      {def.renderSvg({
        instance: part,
        isSelected,
        isRunning,
        isDarkTheme,
        runtime,
      })}
    </>
  ),
  (prev, next) =>
    prev.part === next.part &&
    prev.isSelected === next.isSelected &&
    prev.isRunning === next.isRunning &&
    prev.isDarkTheme === next.isDarkTheme &&
    prev.runtime === next.runtime
);

interface MemoizedBreadboardGroupProps {
  part: PartInstance;
  def: PartDefinition;
  isSelected: boolean;
  isDiagPart: boolean;
  isRunning: boolean;
  isDarkTheme: boolean;
  runtime: PartRuntimeState;
  showHoverLabelZoom: boolean;
  hoveredKey: string | null;
  draftKey: string | null;
  seatedKeySig: string;
  connKeySig: string;
  diagKeySig: string;
  seatedHoleKeys: Set<string>;
  connectedHighlightHoleKeys: Set<string>;
  highlightedPinSet: Set<string>;
  onPartPointerDown: (e: React.PointerEvent<SVGGElement>, part: PartInstance) => void;
}

export const MemoizedBreadboardGroup = React.memo<MemoizedBreadboardGroupProps>(
  ({
    part,
    def,
    isSelected,
    isDiagPart,
    isRunning,
    isDarkTheme,
    runtime,
    showHoverLabelZoom,
    hoveredKey,
    draftKey,
    seatedHoleKeys,
    connectedHighlightHoleKeys,
    highlightedPinSet,
    onPartPointerDown,
  }) => {
    const cx = def.width / 2;
    const cy = def.height / 2;
    const prefix = `${part.instanceId}:`;

    // O(active highlights) instead of iterating all 830 holes unless needed
    const relevantPins = React.useMemo(() => {
      const list: PinDefinition[] = [];
      const activeIds = new Set<string>();
      if (hoveredKey?.startsWith(prefix)) activeIds.add(hoveredKey.slice(prefix.length));
      if (draftKey?.startsWith(prefix)) activeIds.add(draftKey.slice(prefix.length));
      for (const k of seatedHoleKeys) {
        if (k.startsWith(prefix)) activeIds.add(k.slice(prefix.length));
      }
      for (const k of connectedHighlightHoleKeys) {
        if (k.startsWith(prefix)) activeIds.add(k.slice(prefix.length));
      }
      for (const k of highlightedPinSet) {
        if (k.startsWith(prefix)) activeIds.add(k.slice(prefix.length));
      }
      if (activeIds.size === 0) return list;
      for (const pin of def.pins) {
        if (activeIds.has(pin.id)) list.push(pin);
      }
      return list;
    }, [
      def.pins,
      prefix,
      hoveredKey,
      draftKey,
      seatedHoleKeys,
      connectedHighlightHoleKeys,
      highlightedPinSet,
    ]);

    return (
      <g
        transform={`translate(${part.x}, ${part.y}) rotate(${part.rotation}, ${cx}, ${cy})`}
        onPointerDown={(e) => onPartPointerDown(e, part)}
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

        <MemoizedBreadboardBody
          part={part}
          def={def}
          isSelected={isSelected}
          isRunning={isRunning}
          isDarkTheme={isDarkTheme}
          runtime={runtime}
        />

        {relevantPins.map((pin) => {
          const key = `${part.instanceId}:${pin.id}`;
          const isHoverHole = hoveredKey === key;
          const isDraftHole = draftKey === key;
          const isConnHighlight = connectedHighlightHoleKeys.has(key) && !isHoverHole && !isDraftHole;
          const isDiagPin = highlightedPinSet.has(key);
          const isSeated = seatedHoleKeys.has(key);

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
              {showHoverLabelZoom && (isHoverHole || isDraftHole) && (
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
  },
  (prev, next) =>
    prev.part === next.part &&
    prev.isSelected === next.isSelected &&
    prev.isDiagPart === next.isDiagPart &&
    prev.isRunning === next.isRunning &&
    prev.isDarkTheme === next.isDarkTheme &&
    prev.runtime === next.runtime &&
    prev.showHoverLabelZoom === next.showHoverLabelZoom &&
    prev.hoveredKey === next.hoveredKey &&
    prev.draftKey === next.draftKey &&
    prev.seatedKeySig === next.seatedKeySig &&
    prev.connKeySig === next.connKeySig &&
    prev.diagKeySig === next.diagKeySig
);

interface MemoizedPartGroupProps {
  part: PartInstance;
  def: PartDefinition;
  isSelected: boolean;
  isDiagPart: boolean;
  dimmedByNet: boolean;
  isRunning: boolean;
  isDarkTheme: boolean;
  runtime: PartRuntimeState;
  showPinLabelsByZoom: boolean;
  hoveredPinId: string | null;
  draftPinId: string | null;
  diagPinIdsKey: string;
  highlightedPinSet: Set<string>;
  onPartPointerDown: (e: React.PointerEvent<SVGGElement>, part: PartInstance) => void;
  onPinClick: (e: React.MouseEvent<SVGGElement>, endpoint: WireEndpoint) => void;
  onPinPointerDown?: (e: React.PointerEvent<SVGGElement>, endpoint: WireEndpoint) => void;
  onPinHover: (partInstanceId: string, pin: PinDefinition | null) => void;
}

export const MemoizedPartGroup = React.memo<MemoizedPartGroupProps>(
  ({
    part,
    def,
    isSelected,
    isDiagPart,
    dimmedByNet,
    isRunning,
    isDarkTheme,
    runtime,
    showPinLabelsByZoom,
    hoveredPinId,
    draftPinId,
    highlightedPinSet,
    onPartPointerDown,
    onPinClick,
    onPinPointerDown,
    onPinHover,
  }) => {
    const cx = def.width / 2;
    const cy = def.height / 2;

    return (
      <g
        transform={`translate(${part.x}, ${part.y}) rotate(${part.rotation}, ${cx}, ${cy})`}
        onPointerDown={(e) => onPartPointerDown(e, part)}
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
          const isDraftSource = draftPinId === pin.id;
          const isHovered = hoveredPinId === pin.id;
          const isDiagPin = highlightedPinSet.has(`${part.instanceId}:${pin.id}`);
          const showZoomLabel = showPinLabelsByZoom || isHovered || isDraftSource;
          const labelDx = pin.side === 'left' ? -10 : pin.side === 'right' ? 10 : 0;
          const labelDy = pin.side === 'top' ? -9 : pin.side === 'bottom' ? 15 : 3;
          const textAnchor =
            pin.side === 'left' ? 'end' : pin.side === 'right' ? 'start' : 'middle';
          const endpoint: WireEndpoint = { partInstanceId: part.instanceId, pinId: pin.id };

          return (
            <g
              key={pin.id}
              transform={`translate(${pin.x}, ${pin.y})`}
              className="cursor-crosshair"
              onPointerDown={(e) => {
                e.stopPropagation();
                onPinPointerDown?.(e, endpoint);
              }}
              onClick={(e) => onPinClick(e, endpoint)}
              onMouseEnter={() => onPinHover(part.instanceId, pin)}
              onMouseLeave={() => onPinHover(part.instanceId, null)}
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
  },
  (prev, next) =>
    prev.part === next.part &&
    prev.isSelected === next.isSelected &&
    prev.isDiagPart === next.isDiagPart &&
    prev.dimmedByNet === next.dimmedByNet &&
    prev.isRunning === next.isRunning &&
    prev.isDarkTheme === next.isDarkTheme &&
    prev.runtime === next.runtime &&
    prev.showPinLabelsByZoom === next.showPinLabelsByZoom &&
    prev.hoveredPinId === next.hoveredPinId &&
    prev.draftPinId === next.draftPinId &&
    prev.diagPinIdsKey === next.diagPinIdsKey
);

interface MemoizedWireGroupProps {
  wire: WireInstance;
  pathD: string;
  midpoint?: { x: number; y: number };
  fromPos: { x: number; y: number };
  toPos: { x: number; y: number };
  fromIsBoard: boolean;
  toIsBoard: boolean;
  effectiveColor: string;
  strokeWidth: number;
  isClassic: boolean;
  isSelected: boolean;
  isHovered: boolean;
  isDiagTarget: boolean;
  dimmedByNet: boolean;
  hasCurrent: boolean;
  allowGlow: boolean;
  showDots: boolean;
  flowDur: string;
  fromPinToPin: boolean;
  onClick: (e: React.MouseEvent<SVGGElement>, wire: WireInstance) => void;
  onMouseMove: (e: React.MouseEvent<SVGGElement>, wire: WireInstance) => void;
  onMouseLeave: () => void;
  onHandlePointerDown?: (e: React.PointerEvent<SVGCircleElement>, wire: WireInstance) => void;
}

export const MemoizedWireGroup = React.memo<MemoizedWireGroupProps>(
  ({
    wire,
    pathD,
    midpoint,
    fromPos,
    toPos,
    fromIsBoard,
    toIsBoard,
    effectiveColor,
    strokeWidth,
    isClassic,
    isSelected,
    isHovered,
    isDiagTarget,
    dimmedByNet,
    hasCurrent,
    allowGlow,
    showDots,
    flowDur,
    fromPinToPin,
    onClick,
    onMouseMove,
    onMouseLeave,
    onHandlePointerDown,
  }) => {
    return (
      <g
        className="cursor-pointer"
        opacity={dimmedByNet ? 0.22 : 1}
        onClick={(e) => onClick(e, wire)}
        onMouseMove={(e) => onMouseMove(e, wire)}
        onMouseLeave={onMouseLeave}
      >
        <path d={pathD} fill="none" stroke="transparent" strokeWidth={22} />
        {(isSelected || isDiagTarget || isHovered) && (
          <path
            d={pathD}
            fill="none"
            stroke={isDiagTarget ? '#ef4444' : isHovered ? '#22c55e' : '#ff7a3d'}
            strokeWidth={isDiagTarget ? strokeWidth + 6.4 : strokeWidth + 5.2}
            strokeOpacity={isDiagTarget ? 0.45 : isHovered ? 0.35 : 0.42}
            strokeLinecap="round"
          />
        )}
        {isClassic && (
          <path
            d={pathD}
            fill="none"
            stroke="#0b0e14"
            strokeWidth={strokeWidth + 1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        <path
          d={pathD}
          fill="none"
          stroke={effectiveColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={hasCurrent && !isClassic && allowGlow ? 'url(#wire-glow)' : undefined}
        />
        {!isClassic && (
          <path
            d={pathD}
            fill="none"
            stroke="rgba(255,255,255,0.42)"
            strokeWidth={Math.max(0.8, strokeWidth * 0.28)}
            strokeLinecap="round"
            strokeLinejoin="round"
            pointerEvents="none"
          />
        )}
        {hasCurrent && showDots && (
          <path
            d={pathD}
            fill="none"
            stroke="#ffffff"
            strokeWidth={Math.max(2.0, strokeWidth * 0.68)}
            strokeLinecap="round"
            strokeDasharray="2 14"
            opacity={0.9}
            pointerEvents="none"
          >
            <animate
              attributeName="stroke-dashoffset"
              from={fromPinToPin ? '32' : '0'}
              to={fromPinToPin ? '0' : '32'}
              dur={`${flowDur}s`}
              repeatCount="indefinite"
            />
          </path>
        )}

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
          {isClassic && <circle cx={fromPos.x} cy={fromPos.y} r={1.2} fill="#e2e8f0" />}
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
          {isClassic && <circle cx={toPos.x} cy={toPos.y} r={1.2} fill="#e2e8f0" />}
        </g>

        {isSelected && midpoint && (
          <circle
            cx={midpoint.x}
            cy={midpoint.y}
            r={6.2}
            fill="#ff7a3d"
            stroke="#ffffff"
            strokeWidth={1.8}
            className="cursor-grab active:cursor-grabbing"
            data-testid={`wire-drag-handle-${wire.id}`}
            onPointerDown={(e) => {
              e.stopPropagation();
              onHandlePointerDown?.(e, wire);
            }}
          />
        )}

        {wire.label && midpoint && (
          <g transform={`translate(${midpoint.x}, ${midpoint.y})`} pointerEvents="none">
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
  }
);
