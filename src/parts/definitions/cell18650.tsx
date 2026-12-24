import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export interface Cell18650Props extends Record<string, unknown> {
  voltage: number;
}

export const cell18650Part: PartDefinition<Cell18650Props> = {
  id: 'cell-18650',
  name: '18650 Li-Ion Cell (3.7V)',
  category: 'power',
  description: 'High-discharge 18650 rechargeable lithium-ion cell (3.7V nominal, 4.2V full, 0.08Ω internal R).',
  pinoutNote: '2-terminal cylindrical 18650 Li-Ion cell (+ Button top, - Flat bottom).',
  tags: ['18650', 'li-ion', 'lithium', 'battery', '3.7v', 'power'],
  width: 112,
  height: 54,
  defaultProps: { voltage: 3.7 },
  propertySchema: [{ key: 'voltage', label: 'Cell Voltage (3.0–4.2V)', type: 'number', unit: 'V', min: 2.8, max: 4.2, step: 0.1 }],
  pins: [
    { id: 'pos', name: 'Positive (+)', shortLabel: '+', x: 112, y: 27, side: 'right', electricalType: 'power', optional: false },
    { id: 'neg', name: 'Negative (-)', shortLabel: '-', x: 0, y: 27, side: 'left', electricalType: 'ground', optional: false },
  ],
  bomSpec: () => ({
    partName: '18650 Li-Ion Rechargeable Cell (2600mAh)',
    partNumber: 'INR18650-26E',
    valueLabel: '3.7V Nom / 4.2V Max',
    category: 'Transistors & Power',
    approxCostUsd: 4.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'voltage_source', id: `18650_${instance.instanceId}`, posNode: pinNetMap.pos, negNode: pinNetMap.neg, voltage: Number(instance.props.voltage ?? 3.7), seriesResistance: 0.08, posPinId: 'pos', negPinId: 'neg' },
  ],
  getLiveReading: (runtime, props) => ({
    label: `${(props.voltage ?? 3.7).toFixed(1)}V • ${formatCurrent(Math.abs(runtime.pinCurrents.pos ?? 0))}`,
    status: 'normal',
  }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={12} y={10} width={84} height={34} rx={6} fill="#ec4899" stroke="#0f172a" strokeWidth={2.2} />
      <rect x={96} y={18} width={6} height={18} rx={2} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
      <text x={54} y={30} textAnchor="middle" fill="#fff" fontSize={8.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">18650 {String(instance.props.voltage ?? 3.7)}V</text>
    </g>
  ),
};
