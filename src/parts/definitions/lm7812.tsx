import { PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

export const lm7812Part: PartDefinition = {
  id: 'lm7812',
  name: 'LM7812 12V Regulator',
  category: 'ic',
  description: 'Linear +12.0V positive voltage regulator in TO-220 package (1A max, requires >= 14.5V in).',
  pinoutNote: 'L7812CV TO-220 front view (left-to-right): 1 = IN (14.5V–35V), 2 = GND, 3 = OUT (+12.0V).',
  tags: ['lm7812', '7812', '12v', 'regulator', 'linear', 'to-220'],
  width: 90,
  height: 85,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'in', name: 'Pin 1: IN (14.5V–35V)', shortLabel: 'IN', x: 25, y: 85, side: 'bottom', electricalType: 'power', maxVoltage: 35 },
    { id: 'gnd', name: 'Pin 2: GND', shortLabel: 'GND', x: 45, y: 85, side: 'bottom', electricalType: 'ground', optional: false },
    { id: 'out', name: 'Pin 3: OUT (+12.0V)', shortLabel: 'OUT', x: 65, y: 85, side: 'bottom', electricalType: 'power', maxCurrentMa: 1000 },
  ],
  bomSpec: () => ({
    partName: 'LM7812 12V Linear Regulator (TO-220)',
    partNumber: 'L7812CV',
    valueLabel: '12.0V / 1.0A',
    category: 'Transistors & Power',
    approxCostUsd: 0.45,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vin = (runtime.pinVoltages.in ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const hasPass = runtime.pinVoltages.in !== undefined;
    return [
      { kind: 'resistor', id: `7812_q_${instance.instanceId}`, nodeA: pinNetMap.in, nodeB: pinNetMap.gnd, resistance: 1200, pinAId: 'in', pinBId: 'gnd' },
      !hasPass || vin >= 14.0
        ? { kind: 'voltage_source', id: `7812_out_${instance.instanceId}`, posNode: pinNetMap.out, negNode: pinNetMap.gnd, voltage: 12.0, seriesResistance: 0.12, posPinId: 'out' }
        : { kind: 'voltage_source', id: `7812_drop_${instance.instanceId}`, posNode: pinNetMap.out, negNode: pinNetMap.gnd, voltage: Math.max(0, vin - 2.0), seriesResistance: 0.5, posPinId: 'out' },
    ];
  },
  getLiveReading: (runtime) => ({
    label: `12V Reg: ${formatVoltage((runtime.pinVoltages.out ?? 0) - (runtime.pinVoltages.gnd ?? 0))} (${formatCurrent(Math.abs(runtime.pinCurrents.out ?? 0))})`,
    status: 'normal',
  }),
  renderSvg: () => (
    <g>
      {[25, 45, 65].map((x) => (
        <line key={x} x1={x} y1={60} x2={x} y2={85} stroke="#fb923c" strokeWidth={2.8} />
      ))}
      <rect x={20} y={6} width={50} height={22} rx={3} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.8} />
      <circle cx={45} cy={16} r={4.5} fill="#334155" />
      <rect x={18} y={26} width={54} height={36} rx={4} fill="#18181b" stroke="#0f172a" strokeWidth={2.2} />
      <text x={45} y={44} textAnchor="middle" fill="#f8fafc" fontSize={8.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">LM7812</text>
      <text x={45} y={55} textAnchor="middle" fill="#38bdf8" fontSize={6.5} fontFamily="JetBrains Mono, monospace">12.0V 1A</text>
    </g>
  ),
};
