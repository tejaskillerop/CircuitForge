import { PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export const multimeterPart: PartDefinition = {
  id: 'multimeter',
  name: 'Digital Multimeter (Voltmeter)',
  category: 'input',
  description: '10 MΩ high-impedance digital voltmeter probe reading live potential between VΩmA and COM.',
  pinoutNote: '2-probe voltmeter: Red (VΩmA +), Black (COM -). 10 MΩ input impedance (does not load circuit).',
  tags: ['multimeter', 'dmm', 'voltmeter', 'probe', 'lab', 'measure'],
  width: 102,
  height: 92,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'v_ohm', name: 'Red Probe (VΩmA +)', shortLabel: 'V+', x: 0, y: 28, side: 'left', electricalType: 'analog', optional: false },
    { id: 'com', name: 'Black Probe (COM -)', shortLabel: 'COM', x: 0, y: 64, side: 'left', electricalType: 'ground', optional: false },
  ],
  bomSpec: () => ({
    partName: 'Digital Multimeter Probe (Virtual Lab Tool)',
    partNumber: 'LAB-DMM-10M',
    valueLabel: '10 MΩ Voltmeter',
    category: 'Lab Tools',
    approxCostUsd: 0,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `dmm_${instance.instanceId}`, nodeA: pinNetMap.v_ohm, nodeB: pinNetMap.com, resistance: 10_000_000, pinAId: 'v_ohm', pinBId: 'com' },
  ],
  getLiveReading: (runtime) => ({
    label: `DMM ${formatVoltage((runtime.pinVoltages.v_ohm ?? 0) - (runtime.pinVoltages.com ?? 0))}`,
    status: 'normal',
  }),
  renderSvg: ({ runtime }) => {
    const dv = (runtime.pinVoltages.v_ohm ?? 0) - (runtime.pinVoltages.com ?? 0);
    return (
      <g>
        <rect x={14} y={8} width={78} height={76} rx={8} fill="#eab308" stroke="#0f172a" strokeWidth={2.4} />
        <rect x={22} y={16} width={62} height={26} rx={3} fill="#18181b" stroke="#0f172a" strokeWidth={1.4} />
        <text x={53} y={33} textAnchor="middle" fill="#4ade80" fontSize={9.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">{dv.toFixed(2)}V</text>
        <circle cx={53} cy={62} r={13} fill="#334155" stroke="#0f172a" strokeWidth={1.6} />
      </g>
    );
  },
};
