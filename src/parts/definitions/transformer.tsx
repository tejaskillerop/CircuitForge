import { PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface TransformerProps extends Record<string, unknown> {
  secondaryVoltage: number;
}

export const transformerPart: PartDefinition<TransformerProps> = {
  id: 'transformer',
  name: 'Step-Down Transformer',
  category: 'passive',
  description: '4-pin isolated step-down transformer (simplified DC-equivalent secondary output model).',
  pinoutNote: '4-pin transformer: Primary (P1, P2) left, Secondary (S1, S2) right. Simplified model: DC solver models secondary output voltage.',
  tags: ['transformer', 'step-down', 'isolation', 'ac', 'power'],
  width: 112,
  height: 82,
  defaultProps: { secondaryVoltage: 12 },
  propertySchema: [{ key: 'secondaryVoltage', label: 'Secondary Output', type: 'number', unit: 'V', min: 3, max: 48, step: 1 }],
  pins: [
    { id: 'p1', name: 'Primary 1', shortLabel: 'P1', x: 0, y: 24, side: 'left', electricalType: 'passive' },
    { id: 'p2', name: 'Primary 2', shortLabel: 'P2', x: 0, y: 58, side: 'left', electricalType: 'passive' },
    { id: 's1', name: 'Secondary +', shortLabel: 'S1', x: 112, y: 24, side: 'right', electricalType: 'power', maxVoltage: 50 },
    { id: 's2', name: 'Secondary -', shortLabel: 'S2', x: 112, y: 58, side: 'right', electricalType: 'ground' },
  ],
  bomSpec: (props) => ({
    partName: 'Step-Down Power Transformer',
    partNumber: 'TX-12V-1A',
    valueLabel: `${props.secondaryVoltage}V Secondary`,
    category: 'Passives',
    approxCostUsd: 5.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vp = Math.abs((runtime.pinVoltages.p1 ?? 0) - (runtime.pinVoltages.p2 ?? 0));
    const vSec = vp > 1 ? Number(instance.props.secondaryVoltage ?? 12) : Number(instance.props.secondaryVoltage ?? 12);
    return [
      { kind: 'resistor', id: `tx_pri_${instance.instanceId}`, nodeA: pinNetMap.p1, nodeB: pinNetMap.p2, resistance: 120, pinAId: 'p1', pinBId: 'p2' },
      { kind: 'voltage_source', id: `tx_sec_${instance.instanceId}`, posNode: pinNetMap.s1, negNode: pinNetMap.s2, voltage: vSec, seriesResistance: 0.4, posPinId: 's1', negPinId: 's2' },
    ];
  },
  getLiveReading: (runtime, props) => ({
    label: `Sec ${formatVoltage(Math.abs((runtime.pinVoltages.s1 ?? 0) - (runtime.pinVoltages.s2 ?? 0)))} (Nom ${props.secondaryVoltage ?? 12}V)`,
    status: 'normal',
  }),
  renderSvg: ({ instance }) => (
    <g>
      <line x1={0} y1={24} x2={22} y2={24} stroke="#fb923c" strokeWidth={2.8} />
      <line x1={0} y1={58} x2={22} y2={58} stroke="#fb923c" strokeWidth={2.8} />
      <line x1={90} y1={24} x2={112} y2={24} stroke="#38bdf8" strokeWidth={2.8} />
      <line x1={90} y1={58} x2={112} y2={58} stroke="#38bdf8" strokeWidth={2.8} />
      <rect x={22} y={8} width={68} height={66} rx={6} fill="#1e293b" stroke="#0f172a" strokeWidth={2.4} />
      <line x1={52} y1={14} x2={52} y2={68} stroke="#94a3b8" strokeWidth={2} />
      <line x1={58} y1={14} x2={58} y2={68} stroke="#94a3b8" strokeWidth={2} />
      <text x={37} y={44} textAnchor="middle" fill="#fb923c" fontSize={7} fontWeight={800} fontFamily="JetBrains Mono, monospace">PRI</text>
      <text x={74} y={44} textAnchor="middle" fill="#38bdf8" fontSize={7} fontWeight={800} fontFamily="JetBrains Mono, monospace">{String(instance.props.secondaryVoltage ?? 12)}V</text>
    </g>
  ),
};
