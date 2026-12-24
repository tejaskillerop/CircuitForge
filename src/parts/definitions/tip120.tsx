import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export const tip120Part: PartDefinition = {
  id: 'tip120',
  name: 'TIP120 Darlington (TO-220)',
  category: 'ic',
  description: 'High-gain NPN Darlington power transistor (TO-220 B-C-E, 60V / 5A max, ~1.4V Vbe).',
  pinoutNote: 'TIP120 TO-220 front view (left-to-right): 1 = Base (B), 2 = Collector (C / Tab), 3 = Emitter (E).',
  tags: ['tip120', 'darlington', 'npn', 'transistor', 'to-220', 'motor driver'],
  width: 90,
  height: 86,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'b', name: 'Pin 1: Base (B)', shortLabel: 'B', x: 25, y: 86, side: 'bottom', electricalType: 'passive', requiresSeriesResistor: true },
    { id: 'c', name: 'Pin 2: Collector (C)', shortLabel: 'C', x: 45, y: 86, side: 'bottom', electricalType: 'passive', maxCurrentMa: 5000 },
    { id: 'e', name: 'Pin 3: Emitter (E)', shortLabel: 'E', x: 65, y: 86, side: 'bottom', electricalType: 'passive' },
  ],
  bomSpec: () => ({
    partName: 'TIP120 NPN Darlington Transistor (TO-220)',
    partNumber: 'TIP120',
    valueLabel: '60V / 5A (hFE 1000)',
    category: 'Transistors & Power',
    approxCostUsd: 0.65,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vbe = (runtime.pinVoltages.b ?? 0) - (runtime.pinVoltages.e ?? 0);
    return [
      { kind: 'diode', id: `tip_be_${instance.instanceId}`, anodeNode: pinNetMap.b, cathodeNode: pinNetMap.e, forwardVoltage: 1.35, onResistance: 60, anodePinId: 'b', cathodePinId: 'e' },
      { kind: 'resistor', id: `tip_ce_${instance.instanceId}`, nodeA: pinNetMap.c, nodeB: pinNetMap.e, resistance: vbe >= 1.2 ? 0.6 : 1e8, pinAId: 'c', pinBId: 'e' },
    ];
  },
  getLiveReading: (runtime) => ({
    label: `Ic ${formatCurrent(Math.abs(runtime.pinCurrents.c ?? 0))}`,
    status: Math.abs(runtime.pinCurrents.c ?? 0) > 5.0 ? 'danger' : 'normal',
  }),
  renderSvg: () => (
    <g>
      {[25, 45, 65].map((x) => (
        <line key={x} x1={x} y1={60} x2={x} y2={86} stroke="#fb923c" strokeWidth={2.8} />
      ))}
      <rect x={20} y={6} width={50} height={22} rx={3} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.8} />
      <circle cx={45} cy={16} r={4.5} fill="#334155" />
      <rect x={18} y={26} width={54} height={36} rx={4} fill="#18181b" stroke="#0f172a" strokeWidth={2.2} />
      <text x={45} y={44} textAnchor="middle" fill="#f8fafc" fontSize={8.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">TIP120</text>
      <text x={45} y={55} textAnchor="middle" fill="#fb923c" fontSize={6} fontFamily="JetBrains Mono, monospace">B · C · E</text>
    </g>
  ),
};
