import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export const coinCellPart: PartDefinition = {
  id: 'coin-cell',
  name: 'CR2032 Coin Cell (3V)',
  category: 'power',
  description: '3.0V CR2032 lithium coin battery in holder (~15Ω internal resistance, ideal for RTCs/LEDs).',
  pinoutNote: '2-pin CR2032 PCB holder (+ Positive, - Negative).',
  tags: ['coin cell', 'cr2032', '3v', 'battery', 'rtc', 'power'],
  width: 76,
  height: 70,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'pos', name: 'Positive (+3V)', shortLabel: '+', x: 76, y: 24, side: 'right', electricalType: 'power', optional: false },
    { id: 'neg', name: 'Negative (-)', shortLabel: '-', x: 76, y: 46, side: 'right', electricalType: 'ground', optional: false },
  ],
  bomSpec: () => ({
    partName: 'CR2032 3V Lithium Coin Cell + Holder',
    partNumber: 'CR2032-HLD',
    valueLabel: '3.0V / 225mAh',
    category: 'Transistors & Power',
    approxCostUsd: 0.9,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'voltage_source', id: `cr2032_${instance.instanceId}`, posNode: pinNetMap.pos, negNode: pinNetMap.neg, voltage: 3.0, seriesResistance: 15.0, posPinId: 'pos', negPinId: 'neg' },
  ],
  getLiveReading: (runtime) => ({
    label: `3.0V • ${formatCurrent(Math.abs(runtime.pinCurrents.pos ?? 0))}`,
    status: 'normal',
  }),
  renderSvg: () => (
    <g>
      <circle cx={36} cy={35} r={24} fill="#cbd5e1" stroke="#0f172a" strokeWidth={2.4} />
      <circle cx={36} cy={35} r={19} fill="#94a3b8" stroke="#475569" strokeWidth={1} />
      <text x={36} y={33} textAnchor="middle" fill="#0f172a" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">CR2032</text>
      <text x={36} y={43} textAnchor="middle" fill="#0f172a" fontSize={6.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">3V +</text>
    </g>
  ),
};
