import { PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

export interface BuckProps extends Record<string, unknown> {
  outputVoltage: number;
}

export const lm2596BuckPart: PartDefinition<BuckProps> = {
  id: 'lm2596-buck',
  name: 'LM2596 Buck Converter',
  category: 'power',
  description: 'DC-DC step-down buck converter module (IN 4–35V → adjustable OUT 1.25–30V @ 3A max).',
  pinoutNote: 'LM2596HW/S 4-pad module: IN+, IN- (left); OUT+, OUT- (right). Simplified steady-state DC-DC model.',
  tags: ['lm2596', 'buck', 'step-down', 'dc-dc', 'power'],
  width: 120,
  height: 76,
  defaultProps: { outputVoltage: 5.0 },
  propertySchema: [{ key: 'outputVoltage', label: 'Trimmer Output Voltage', type: 'number', unit: 'V', min: 1.25, max: 24, step: 0.1 }],
  pins: [
    { id: 'in_pos', name: 'IN+ (4V–35V)', shortLabel: 'IN+', x: 0, y: 22, side: 'left', electricalType: 'power', maxVoltage: 35, optional: false },
    { id: 'in_neg', name: 'IN- (GND)', shortLabel: 'IN-', x: 0, y: 54, side: 'left', electricalType: 'ground', optional: false },
    { id: 'out_pos', name: 'OUT+ (Regulated)', shortLabel: 'OUT+', x: 120, y: 22, side: 'right', electricalType: 'power', maxCurrentMa: 3000 },
    { id: 'out_neg', name: 'OUT- (GND)', shortLabel: 'OUT-', x: 120, y: 54, side: 'right', electricalType: 'ground' },
  ],
  bomSpec: (props) => ({
    partName: 'LM2596 DC-DC Buck Step-Down Module',
    partNumber: 'LM2596S-ADJ',
    valueLabel: `Set ${props.outputVoltage}V / 3A`,
    category: 'Transistors & Power',
    approxCostUsd: 1.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vin = (runtime.pinVoltages.in_pos ?? 0) - (runtime.pinVoltages.in_neg ?? 0);
    const vset = Number(instance.props.outputVoltage ?? 5.0);
    const vout = runtime.pinVoltages.in_pos === undefined ? vset : Math.max(0, Math.min(vset, vin - 0.5));
    return [
      { kind: 'resistor', id: `buck_gnd_${instance.instanceId}`, nodeA: pinNetMap.in_neg, nodeB: pinNetMap.out_neg, resistance: 0.02, pinAId: 'in_neg', pinBId: 'out_neg' },
      { kind: 'resistor', id: `buck_in_${instance.instanceId}`, nodeA: pinNetMap.in_pos, nodeB: pinNetMap.in_neg, resistance: 250, pinAId: 'in_pos', pinBId: 'in_neg' },
      { kind: 'voltage_source', id: `buck_out_${instance.instanceId}`, posNode: pinNetMap.out_pos, negNode: pinNetMap.out_neg, voltage: vout, seriesResistance: 0.08, posPinId: 'out_pos', negPinId: 'out_neg' },
    ];
  },
  getLiveReading: (runtime) => ({
    label: `Buck ${formatVoltage((runtime.pinVoltages.out_pos ?? 0) - (runtime.pinVoltages.out_neg ?? 0))} (${formatCurrent(Math.abs(runtime.pinCurrents.out_pos ?? 0))})`,
    status: 'normal',
  }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={10} y={8} width={100} height={60} rx={6} fill="#172542" stroke="#0f172a" strokeWidth={2.2} />
      <rect x={44} y={18} width={28} height={24} rx={3} fill="#334155" stroke="#0f172a" strokeWidth={1.6} />
      <text x={58} y={33} textAnchor="middle" fill="#cbd5e1" fontSize={7} fontWeight={800}>330</text>
      <rect x={80} y={20} width={14} height={20} rx={2} fill="#1d4ed8" stroke="#0f172a" strokeWidth={1.2} />
      <text x={60} y={58} textAnchor="middle" fill="#fb923c" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">LM2596 → {String(instance.props.outputVoltage ?? 5)}V</text>
    </g>
  ),
};
