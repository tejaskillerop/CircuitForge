import { PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

export interface BenchPsuProps extends Record<string, unknown> {
  voltage: number;
  currentLimitA: number;
}

export const benchPsuPart: PartDefinition<BenchPsuProps> = {
  id: 'bench-psu',
  name: 'Bench Power Supply (0–30V)',
  category: 'power',
  description: 'Adjustable CV/CC laboratory DC bench power supply with live voltage & current readout.',
  pinoutNote: '2-banana-jack output: Red (+) and Black (-). Warns when load exceeds CC current limit.',
  tags: ['bench psu', 'power supply', 'lab', 'adjustable', 'cc/cv'],
  width: 128,
  height: 86,
  defaultProps: { voltage: 5.0, currentLimitA: 2.0 },
  propertySchema: [
    { key: 'voltage', label: 'Set Voltage (V)', type: 'number', unit: 'V', min: 0.5, max: 30, step: 0.5 },
    { key: 'currentLimitA', label: 'Current Limit (A)', type: 'number', unit: 'A', min: 0.1, max: 5, step: 0.1 },
  ],
  pins: [
    { id: 'pos', name: 'Red Jack (+)', shortLabel: '+', x: 128, y: 28, side: 'right', electricalType: 'power', optional: false },
    { id: 'neg', name: 'Black Jack (-)', shortLabel: '-', x: 128, y: 58, side: 'right', electricalType: 'ground', optional: false },
  ],
  bomSpec: () => ({
    partName: '30V 5A Adjustable Bench DC Power Supply (Virtual)',
    partNumber: 'LAB-PSU-3005',
    valueLabel: 'Virtual Test Instrument',
    category: 'Lab Tools',
    approxCostUsd: 0,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'voltage_source', id: `bpsu_${instance.instanceId}`, posNode: pinNetMap.pos, negNode: pinNetMap.neg, voltage: Number(instance.props.voltage ?? 5.0), seriesResistance: 0.05, posPinId: 'pos', negPinId: 'neg' },
  ],
  getLiveReading: (runtime, props) => {
    const i = Math.abs(runtime.pinCurrents.pos ?? 0);
    const cc = i > (props.currentLimitA ?? 2.0);
    return {
      label: `${formatVoltage((runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0))} • ${formatCurrent(i)}`,
      status: cc ? 'warning' : 'normal',
    };
  },
  renderSvg: ({ instance, runtime }) => {
    const v = Math.abs((runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0));
    const i = Math.abs(runtime.pinCurrents.pos ?? 0);
    return (
      <g>
        <rect x={8} y={8} width={108} height={70} rx={7} fill="#1e2430" stroke="#0f172a" strokeWidth={2.4} />
        <rect x={16} y={16} width={92} height={32} rx={4} fill="#090d16" stroke="#334155" strokeWidth={1.2} />
        <text x={62} y={30} textAnchor="middle" fill="#4ade80" fontSize={9} fontWeight={800} fontFamily="JetBrains Mono, monospace">{v > 0 ? v.toFixed(2) : Number(instance.props.voltage ?? 5).toFixed(2)} V</text>
        <text x={62} y={42} textAnchor="middle" fill="#fb923c" fontSize={8} fontWeight={800} fontFamily="JetBrains Mono, monospace">{i.toFixed(3)} A</text>
        <text x={62} y={66} textAnchor="middle" fill="#94a3b8" fontSize={6.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">BENCH PSU</text>
      </g>
    );
  },
};
