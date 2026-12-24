import { PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

export interface SolarProps extends Record<string, unknown> {
  sunlightPct: number;
  vocMax: number;
}

export const solarPanelPart: PartDefinition<SolarProps> = {
  id: 'solar-panel',
  name: 'Solar Panel (6V PV)',
  category: 'power',
  description: 'Miniature photovoltaic solar cell with adjustable sunlight intensity slider (0–100%).',
  pinoutNote: '2-lead PV solar panel (+ Positive, - Negative). Output scales with sunlight slider.',
  tags: ['solar', 'pv', 'photovoltaic', 'panel', 'renewable', 'power'],
  width: 118,
  height: 82,
  defaultProps: { sunlightPct: 80, vocMax: 6.0 },
  propertySchema: [
    { key: 'sunlightPct', label: 'Sunlight Intensity (%)', type: 'number', unit: '%', min: 0, max: 100, step: 5 },
    { key: 'vocMax', label: 'Open-Circuit Voltage (Voc)', type: 'number', unit: 'V', min: 1.5, max: 24, step: 0.5 },
  ],
  pins: [
    { id: 'pos', name: 'Solar +', shortLabel: '+', x: 118, y: 26, side: 'right', electricalType: 'power', optional: false },
    { id: 'neg', name: 'Solar -', shortLabel: '-', x: 118, y: 56, side: 'right', electricalType: 'ground', optional: false },
  ],
  bomSpec: (props) => ({
    partName: '6V Mini Monocrystalline Solar Panel',
    partNumber: 'PV-6V-1W',
    valueLabel: `${props.vocMax ?? 6}V @ ${props.sunlightPct ?? 80}% Sun`,
    category: 'Transistors & Power',
    approxCostUsd: 3.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const sun = Math.max(0, Math.min(100, Number(instance.props.sunlightPct ?? 80))) / 100;
    const voc = Number(instance.props.vocMax ?? 6.0) * (0.25 + 0.75 * Math.sqrt(sun));
    const rInt = sun > 0.05 ? 4.0 / sun : 10000;
    return [
      { kind: 'voltage_source', id: `sol_${instance.instanceId}`, posNode: pinNetMap.pos, negNode: pinNetMap.neg, voltage: sun > 0.02 ? voc : 0, seriesResistance: rInt, posPinId: 'pos', negPinId: 'neg' },
    ];
  },
  getLiveReading: (runtime, props) => ({
    label: `☀ ${props.sunlightPct ?? 80}% • ${formatVoltage((runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0))} (${formatCurrent(Math.abs(runtime.pinCurrents.pos ?? 0))})`,
    status: 'normal',
  }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={8} y={8} width={98} height={66} rx={5} fill="#0f172a" stroke="#090d16" strokeWidth={2.4} />
      <rect x={14} y={14} width={86} height={54} rx={3} fill="#1e3a8a" />
      {[34, 57, 80].map((x) => (
        <line key={x} x1={x} y1={14} x2={x} y2={68} stroke="#60a5fa" strokeWidth={1} opacity={0.7} />
      ))}
      {[32, 50].map((y) => (
        <line key={y} x1={14} y1={y} x2={100} y2={y} stroke="#60a5fa" strokeWidth={1} opacity={0.7} />
      ))}
      <text x={57} y={45} textAnchor="middle" fill="#facc15" fontSize={8} fontWeight={800} fontFamily="JetBrains Mono, monospace">☀ {String(instance.props.sunlightPct ?? 80)}%</text>
    </g>
  ),
};
