import { PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export const tp4056Part: PartDefinition = {
  id: 'tp4056',
  name: 'TP4056 Li-Ion Charger',
  category: 'power',
  description: '1A single-cell 3.7V/4.2V Li-Ion charger with DW01A protection (IN+, IN-, B+, B-, OUT+, OUT-).',
  pinoutNote: 'TP4056 + DW01A 6-pad board: IN+/IN- (5V USB input), B+/B- (18650 cell), OUT+/OUT- (protected load). Simplified model.',
  tags: ['tp4056', 'li-ion', '18650', 'charger', 'bms', 'power'],
  width: 118,
  height: 82,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'in_pos', name: 'IN+ (+5V)', shortLabel: 'IN+', x: 0, y: 24, side: 'left', electricalType: 'power', maxVoltage: 6.0 },
    { id: 'in_neg', name: 'IN- (GND)', shortLabel: 'IN-', x: 0, y: 58, side: 'left', electricalType: 'ground' },
    { id: 'b_pos', name: 'B+ (Cell +)', shortLabel: 'B+', x: 118, y: 18, side: 'right', electricalType: 'power', maxVoltage: 4.3 },
    { id: 'b_neg', name: 'B- (Cell -)', shortLabel: 'B-', x: 118, y: 36, side: 'right', electricalType: 'ground' },
    { id: 'out_pos', name: 'OUT+ (Load +)', shortLabel: 'OUT+', x: 118, y: 54, side: 'right', electricalType: 'power', maxVoltage: 4.3 },
    { id: 'out_neg', name: 'OUT- (Load -)', shortLabel: 'OUT-', x: 118, y: 70, side: 'right', electricalType: 'ground' },
  ],
  bomSpec: () => ({
    partName: 'TP4056 1A Li-Ion Charger w/ Protection',
    partNumber: 'TP4056-DW01A',
    valueLabel: '5V In → 4.2V Charge / 3A Prot',
    category: 'Transistors & Power',
    approxCostUsd: 0.75,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `tp_g_${instance.instanceId}`, nodeA: pinNetMap.in_neg, nodeB: pinNetMap.out_neg, resistance: 0.05, pinAId: 'in_neg', pinBId: 'out_neg' },
    { kind: 'resistor', id: `tp_bg_${instance.instanceId}`, nodeA: pinNetMap.b_neg, nodeB: pinNetMap.out_neg, resistance: 0.05, pinAId: 'b_neg', pinBId: 'out_neg' },
    { kind: 'voltage_source', id: `tp_chg_${instance.instanceId}`, posNode: pinNetMap.b_pos, negNode: pinNetMap.b_neg, voltage: 4.1, seriesResistance: 0.3, posPinId: 'b_pos', negPinId: 'b_neg' },
    { kind: 'resistor', id: `tp_load_${instance.instanceId}`, nodeA: pinNetMap.b_pos, nodeB: pinNetMap.out_pos, resistance: 0.08, pinAId: 'b_pos', pinBId: 'out_pos' },
  ],
  getLiveReading: (runtime) => ({
    label: `Cell ${formatVoltage((runtime.pinVoltages.b_pos ?? 0) - (runtime.pinVoltages.b_neg ?? 0))}`,
    status: 'normal',
  }),
  renderSvg: ({ isRunning }) => (
    <g>
      <rect x={10} y={8} width={98} height={66} rx={6} fill="#172542" stroke="#0f172a" strokeWidth={2.2} />
      <rect x={2} y={28} width={12} height={24} rx={2} fill="#64748b" stroke="#0f172a" strokeWidth={1.4} />
      <circle cx={34} cy={22} r={3} fill={isRunning ? '#ef4444' : '#475569'} />
      <circle cx={44} cy={22} r={3} fill={isRunning ? '#38bdf8' : '#475569'} />
      <text x={59} y={46} textAnchor="middle" fill="#f8fafc" fontSize={8.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">TP4056</text>
    </g>
  ),
};
