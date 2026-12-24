import React from 'react';
import { Info } from 'lucide-react';
import { PartDefinition, PartInstance, PartRuntimeState } from '@/parts/types';
import { isBreadboardPartId } from '@/parts/definitions/breadboard';

interface PinoutDiagramViewProps {
  definition: PartDefinition;
  instance: PartInstance;
  isDarkTheme: boolean;
  isRunning: boolean;
  runtime?: PartRuntimeState;
}

const PIN_COLOR: Record<string, string> = {
  power: '#fb923c',
  ground: '#2dd4bf',
  digital: '#38bdf8',
  pwm: '#a78bfa',
  analog: '#fbbf24',
  output: '#f472b6',
  passive: '#cbd5e1',
};

export const PinoutDiagramView: React.FC<PinoutDiagramViewProps> = ({
  definition,
  instance,
  isDarkTheme,
  isRunning,
  runtime,
}) => {
  const pad = 26;
  const vbWidth = definition.width + pad * 2;
  const vbHeight = definition.height + pad * 2;

  const defaultRuntime: PartRuntimeState = runtime ?? {
    pinVoltages: {},
    pinCurrents: {},
    powerWatts: 0,
    simTimeSec: 0,
  };

  return (
    <div className="space-y-2 rounded-2xl border border-white/25 bg-white/10 p-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Datasheet Pinout ({definition.pins.length} pins)
        </span>
        {definition.bomSpec(instance.props).partNumber && (
          <span className="rounded-full border border-white/25 bg-white/15 px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
            {definition.bomSpec(instance.props).partNumber}
          </span>
        )}
      </div>

      {/* Enlarged Vector Pinout Card */}
      <div className="flex items-center justify-center rounded-xl border border-white/20 bg-slate-950/35 p-2">
        <svg
          viewBox={`-${pad} -${pad} ${vbWidth} ${vbHeight}`}
          className="max-h-36 w-full"
          role="img"
          aria-label={`${definition.name} pinout diagram`}
        >
          {definition.renderSvg({
            instance,
            isSelected: false,
            isRunning,
            isDarkTheme,
            runtime: defaultRuntime,
          })}
          {!isBreadboardPartId(definition.id) &&
            definition.pins.map((pin) => {
              const color = PIN_COLOR[pin.electricalType] ?? '#cbd5e1';
              const dx = pin.side === 'left' ? -12 : pin.side === 'right' ? 12 : 0;
              const dy = pin.side === 'top' ? -10 : pin.side === 'bottom' ? 13 : 0;
              return (
                <g key={pin.id}>
                  <circle
                    cx={pin.x}
                    cy={pin.y}
                    r="4"
                    fill={color}
                    stroke="#0f172a"
                    strokeWidth="1.2"
                  />
                  <text
                    x={pin.x + dx}
                    y={pin.y + dy}
                    textAnchor="middle"
                    fill={color}
                    fontSize="6.5"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {pin.shortLabel ?? pin.id}
                  </text>
                </g>
              );
            })}
        </svg>
      </div>

      {definition.pinoutNote && (
        <div className="flex items-start gap-1.5 rounded-xl border border-sky-400/25 bg-sky-500/10 px-2.5 py-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
          <span>{definition.pinoutNote}</span>
        </div>
      )}
    </div>
  );
};
