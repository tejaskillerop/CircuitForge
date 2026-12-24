import { PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

export interface BoostProps extends Record<string, unknown> {
  outputVoltage: number;
}

export const mt3608BoostPart: PartDefinition<BoostProps> = {
  id: 'mt3608-boost',
  name: 'MT3608 Boost Converter',
  category: 'power',
  description: 'DC-DC step-up boost module (IN 2–24V → OUT up to 28V @ 2A peak).',
  pinoutNote: 'MT3608 4-pad boost module: IN+, IN- (left); OUT+, OUT- (right). Simplified steady-state model.',
  tags: ['mt3608', 'boost', 'step-up', 'dc-dc', 'power'],
  width: 114,
  height: 72,
  defaultProps: { outputVoltage: 12.0 },
  propertySchema: [{ key: 'outputVoltage', label: 'Target Output Voltage', type: 'number', unit: 'V', min: 3.3, max: 28, step: 0.5 }],
  pins: [
    { id: 'in_pos', name: 'IN+ (2V–24V)', shortLabel: 'IN+', x: 0, y: 20, side: 'left', electricalType: 'power', maxVoltage: 24, optional: false },
    { id: 'in_neg', name: 'IN- (GND)', shortLabel: 'IN-', x: 0, y: 52, side: 'left', electricalType: 'ground', optional: false },
    { id: 'out_pos', name: 'OUT+ (Boosted)', shortLabel: 'OUT+', x: 114, y: 20, side: 'right', electricalType: 'power', maxCurrentMa: 2000 },
    { id: 'out_neg', name: 'OUT- (GND)', shortLabel: 'OUT-', x: 114, y: 52, side: 'right', electricalType: 'ground' },
  ],
  bomSpec: (props) => ({
    partName: 'MT3608 DC-DC Step-Up Boost Module',
    partNumber: 'MT3608-BOOST',
    valueLabel: `Set ${props.outputVoltage}V / 2A`,
    category: 'Transistors & Power',
    approxCostUsd: 1.1,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vin = (runtime.pinVoltages.in_pos ?? 0) - (runtime.pinVoltages.in_neg ?? 0);
    const vset = Number(instance.props.outputVoltage ?? 12.0);
    const vout = runtime.pinVoltages.in_pos === undefined ? vset : vin >= 1.8 ? Math.max(vin, vset) : 0;
    return [
      { kind: 'resistor', id: `boost_gnd_${instance.instanceId}`, nodeA: pinNetMap.in_neg, nodeB: pinNetMap.out_neg, resistance: 0.02, pinAId: 'in_neg', pinBId: 'out_neg' },
      { kind: 'voltage_source', id: `boost_out_${instance.instanceId}`, posNode: pinNetMap.out_pos, negNode: pinNetMap.out_neg, voltage: vout, seriesResistance: 0.15, posPinId: 'out_pos', negPinId: 'out_neg' },
    ];
  },
  getLiveReading: (runtime) => ({
    label: `Boost ${formatVoltage((runtime.pinVoltages.out_pos ?? 0) - (runtime.pinVoltages.out_neg ?? 0))} (${formatCurrent(Math.abs(runtime.pinCurrents.out_pos ?? 0))})`,
    status: 'normal',
  }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={10} y={8} width={94} height={56} rx={6} fill="#182a3a" stroke="#0f172a" strokeWidth={2.2} />
      <rect x={44} y={18} width={24} height={22} rx={3} fill="#334155" stroke="#0f172a" strokeWidth={1.5} />
      <text x={56} y={54} textAnchor="middle" fill="#4ade80" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">MT3608 → {String(instance.props.outputVoltage ?? 12)}V</text>
    </g>
  ),
};
