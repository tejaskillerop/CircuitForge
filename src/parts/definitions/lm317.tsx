import { PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface Lm317Props extends Record<string, unknown> {
  setVoltage: number;
}

export const lm317Part: PartDefinition<Lm317Props> = {
  id: 'lm317',
  name: 'LM317 Adjustable Regulator',
  category: 'ic',
  description: 'Adjustable 1.25V–37V linear positive regulator (TO-220 ADJ-OUT-IN pinout).',
  pinoutNote: 'TI LM317T TO-220 front view (left-to-right): 1 = ADJ, 2 = VOUT (also Tab!), 3 = VIN. Note: Pin order differs from LM7805! Simplified model uses ADJ feedback or target voltage.',
  tags: ['lm317', 'adjustable', 'regulator', 'linear', 'to-220'],
  width: 90,
  height: 86,
  defaultProps: { setVoltage: 5.0 },
  propertySchema: [{ key: 'setVoltage', label: 'Target Vout (Simplified)', type: 'number', unit: 'V', min: 1.25, max: 30, step: 0.25 }],
  pins: [
    { id: 'adj', name: 'Pin 1: ADJ (1.25V Ref)', shortLabel: 'ADJ', x: 25, y: 86, side: 'bottom', electricalType: 'analog' },
    { id: 'out', name: 'Pin 2: VOUT (Tab)', shortLabel: 'OUT', x: 45, y: 86, side: 'bottom', electricalType: 'power', maxCurrentMa: 1500 },
    { id: 'in', name: 'Pin 3: VIN (up to 40V)', shortLabel: 'IN', x: 65, y: 86, side: 'bottom', electricalType: 'power', maxVoltage: 40 },
  ],
  bomSpec: () => ({
    partName: 'LM317T Adjustable Voltage Regulator (TO-220)',
    partNumber: 'LM317T',
    valueLabel: '1.25–37V / 1.5A (ADJ-OUT-IN)',
    category: 'Transistors & Power',
    approxCostUsd: 0.45,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vin = runtime.pinVoltages.in ?? 0;
    const target = Math.min(Math.max(1.25, Number(instance.props.setVoltage ?? 5.0)), Math.max(1.25, vin - 2.0));
    return [
      { kind: 'voltage_source', id: `317_out_${instance.instanceId}`, posNode: pinNetMap.out, negNode: pinNetMap.adj, voltage: Math.max(1.25, target), seriesResistance: 0.15, posPinId: 'out' },
    ];
  },
  getLiveReading: (runtime, props) => ({
    label: `Out ${formatVoltage(runtime.pinVoltages.out ?? 0)} (Set ${props.setVoltage ?? 5.0}V)`,
    status: 'normal',
  }),
  renderSvg: () => (
    <g>
      {[25, 45, 65].map((x) => (
        <line key={x} x1={x} y1={60} x2={x} y2={86} stroke="#fb923c" strokeWidth={2.8} />
      ))}
      <rect x={20} y={6} width={50} height={22} rx={3} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.8} />
      <circle cx={45} cy={16} r={4.5} fill="#334155" />
      <rect x={18} y={26} width={54} height={36} rx={4} fill="#18181b" stroke="#0f172a" strokeWidth={2.2} />
      <text x={45} y={44} textAnchor="middle" fill="#f8fafc" fontSize={8.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">LM317</text>
      <text x={45} y={55} textAnchor="middle" fill="#facc15" fontSize={5.8} fontFamily="JetBrains Mono, monospace">ADJ·OUT·IN</text>
    </g>
  ),
};
