import { PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';
import { formatResistanceLabel } from './resistor';

export interface PotentiometerProps extends Record<string, unknown> {
  totalResistance: number;
  position: number; // 0..100 %
}

export const potentiometerPart: PartDefinition<PotentiometerProps> = {
  id: 'potentiometer',
  name: 'Potentiometer',
  category: 'input',
  description: 'WH148 rotary 3-terminal variable resistor for voltage dividers, dimmers, or Arduino analog inputs.',
  pinoutNote: 'WH148 / PTV09 shaft-facing pinout left-to-right: 1 = CCW End, 2 = Wiper (Center), 3 = CW End.',
  tags: ['potentiometer', 'pot', 'variable', 'knob', 'divider', 'input'],
  model3d: { kind: 'potentiometer' },
  width: 80,
  height: 80,
  defaultProps: {
    totalResistance: 10_000,
    position: 50,
  },
  propertySchema: [
    {
      key: 'totalResistance',
      label: 'Total Resistance',
      type: 'number',
      unit: 'Ω',
      min: 100,
      max: 1_000_000,
      step: 500,
    },
    {
      key: 'position',
      label: 'Knob Position',
      type: 'number',
      unit: '%',
      min: 0,
      max: 100,
      step: 5,
    },
  ],
  pins: [
    {
      id: 'left',
      name: 'Terminal 1',
      shortLabel: '1',
      x: 20,
      y: 80,
      side: 'bottom',
      electricalType: 'passive',
    },
    {
      id: 'wiper',
      name: 'Wiper (Output)',
      shortLabel: 'W',
      x: 40,
      y: 80,
      side: 'bottom',
      electricalType: 'analog',
    },
    {
      id: 'right',
      name: 'Terminal 2',
      shortLabel: '2',
      x: 60,
      y: 80,
      side: 'bottom',
      electricalType: 'passive',
    },
  ],
  bomSpec: (props) => ({
    partName: `Rotary Potentiometer (${formatResistanceLabel(Number(props.totalResistance ?? 10000))})`,
    partNumber: 'WH148-B10K',
    valueLabel: formatResistanceLabel(Number(props.totalResistance ?? 10000)),
    category: 'Input',
    approxCostUsd: 0.6,
  }),
  onCanvasInteract: (instance, action) => {
    if (action.type === 'toggle') {
      const next = (Number(instance.props.position ?? 50) + 25) % 125;
      return { position: next > 100 ? 0 : next };
    }
    if (action.type === 'set' && typeof action.value === 'number') {
      return { position: Math.max(0, Math.min(100, action.value)) };
    }
    return undefined;
  },
  getElectricalElements: ({ instance, pinNetMap }) => {
    const total = Math.max(10, Number(instance.props.totalResistance ?? 10000));
    const ratio = Math.max(0.005, Math.min(0.995, Number(instance.props.position ?? 50) / 100));
    const rLeft = total * ratio;
    const rRight = total * (1 - ratio);
    return [
      {
        kind: 'resistor',
        id: `pot_l_${instance.instanceId}`,
        nodeA: pinNetMap.left,
        nodeB: pinNetMap.wiper,
        resistance: rLeft,
        pinAId: 'left',
        pinBId: 'wiper',
      },
      {
        kind: 'resistor',
        id: `pot_r_${instance.instanceId}`,
        nodeA: pinNetMap.wiper,
        nodeB: pinNetMap.right,
        resistance: rRight,
        pinAId: 'wiper',
        pinBId: 'right',
      },
    ];
  },
  getLiveReading: (runtime, props) => ({
    label: `${props.position}% • Wiper ${formatVoltage(runtime.pinVoltages.wiper ?? 0)}`,
    status: 'normal',
  }),
  renderSvg: ({ instance }) => {
    const pos = Number(instance.props.position ?? 50);
    const angle = -135 + (pos / 100) * 270;
    return (
      <g className="cursor-pointer">
        {/* 3 WH148 Solder Lug Leads */}
        {[20, 40, 60].map((x, idx) => (
          <g key={x}>
            <line x1={x} y1="56" x2={x} y2="80" stroke="#0b0e14" strokeWidth="5.2" strokeLinecap="round" />
            <line x1={x} y1="56" x2={x} y2="80" stroke={idx === 1 ? '#ff7a3d' : '#cbd5e1'} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        ))}
        {/* Phenolic Wafer Block + Brushed Steel Can */}
        <rect x="14" y="50" width="52" height="12" rx="2" fill="#78350f" stroke="#0b0e14" strokeWidth="2" />
        <circle cx="40" cy="34" r="23" fill="#475569" stroke="#0b0e14" strokeWidth="2.4" />
        <circle cx="40" cy="34" r="18" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1.6" />
        {/* Rotatable Knurled Fluted Knob */}
        <g transform={`translate(40, 34) rotate(${angle})`}>
          <circle r="13" fill="#1e293b" stroke="#0b0e14" strokeWidth="2" />
          <line x1="0" y1="-2" x2="0" y2="-12" stroke="#ff7a3d" strokeWidth="3.2" strokeLinecap="round" />
          <circle r="3.5" fill="#64748b" />
        </g>
        <text x="40" y="75" textAnchor="middle" fill="#cbd5e1" fontSize="6.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          {pos}%
        </text>
      </g>
    );
  },
};
