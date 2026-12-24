import { PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface VaristorProps extends Record<string, unknown> {
  clampVoltage: number;
}

export const varistorMovPart: PartDefinition<VaristorProps> = {
  id: 'varistor-mov',
  name: 'Varistor (MOV)',
  category: 'passive',
  description: 'Metal Oxide Varistor (surge protection) that conducts when voltage exceeds its clamp threshold.',
  pinoutNote: '2-pin non-polarized Metal Oxide Varistor (MOV).',
  tags: ['varistor', 'mov', 'surge', 'protection', 'passive'],
  width: 90,
  height: 56,
  defaultProps: { clampVoltage: 18 },
  propertySchema: [{ key: 'clampVoltage', label: 'Clamp Voltage', type: 'number', unit: 'V', min: 5, max: 400, step: 1 }],
  pins: [
    { id: 'a', name: 'Lead A', shortLabel: 'A', x: 0, y: 28, side: 'left', electricalType: 'passive' },
    { id: 'b', name: 'Lead B', shortLabel: 'B', x: 90, y: 28, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: (props) => ({
    partName: 'Metal Oxide Varistor (MOV)',
    partNumber: 'MOV-14D',
    valueLabel: `${props.clampVoltage}V Clamp`,
    category: 'Passives',
    approxCostUsd: 0.25,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const dv = Math.abs((runtime.pinVoltages.a ?? 0) - (runtime.pinVoltages.b ?? 0));
    const clamp = Number(instance.props.clampVoltage ?? 18);
    return [{ kind: 'resistor', id: `mov_${instance.instanceId}`, nodeA: pinNetMap.a, nodeB: pinNetMap.b, resistance: dv >= clamp ? 2.5 : 1_000_000, pinAId: 'a', pinBId: 'b' }];
  },
  getLiveReading: (runtime, props) => {
    const dv = Math.abs((runtime.pinVoltages.a ?? 0) - (runtime.pinVoltages.b ?? 0));
    return { label: `${formatVoltage(dv)} / ${props.clampVoltage ?? 18}V`, status: dv >= (props.clampVoltage ?? 18) ? 'warning' : 'normal' };
  },
  renderSvg: () => (
    <g>
      <line x1={0} y1={28} x2={28} y2={28} stroke="#fb923c" strokeWidth={2.8} />
      <line x1={62} y1={28} x2={90} y2={28} stroke="#fb923c" strokeWidth={2.8} />
      <circle cx={45} cy={28} r={17} fill="#1d4ed8" stroke="#0f172a" strokeWidth={2.2} />
      <text x={45} y={31} textAnchor="middle" fill="#f8fafc" fontSize={8} fontWeight={800} fontFamily="JetBrains Mono, monospace">MOV</text>
    </g>
  ),
};
