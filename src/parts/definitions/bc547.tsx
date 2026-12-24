import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export const bc547Part: PartDefinition = {
  id: 'bc547',
  name: 'BC547 NPN Transistor',
  category: 'ic',
  description: 'General-purpose NPN BJT in TO-92 package (Collector-Base-Emitter pinout, 100 mA max).',
  pinoutNote: 'BC547 TO-92 flat-face front view (left-to-right): 1 = Collector (C), 2 = Base (B), 3 = Emitter (E). Note: reversed vs 2N2222!',
  tags: ['bc547', 'npn', 'transistor', 'bjt', 'to-92'],
  width: 82,
  height: 76,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'c', name: 'Pin 1: Collector (C)', shortLabel: 'C', x: 21, y: 76, side: 'bottom', electricalType: 'passive', maxCurrentMa: 100 },
    { id: 'b', name: 'Pin 2: Base (B)', shortLabel: 'B', x: 41, y: 76, side: 'bottom', electricalType: 'passive', requiresSeriesResistor: true },
    { id: 'e', name: 'Pin 3: Emitter (E)', shortLabel: 'E', x: 61, y: 76, side: 'bottom', electricalType: 'passive' },
  ],
  bomSpec: () => ({
    partName: 'BC547B NPN Transistor (TO-92)',
    partNumber: 'BC547B',
    valueLabel: '45V / 100mA (C-B-E)',
    category: 'Transistors & Power',
    approxCostUsd: 0.08,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vbe = (runtime.pinVoltages.b ?? 0) - (runtime.pinVoltages.e ?? 0);
    const on = vbe >= 0.6;
    return [
      { kind: 'diode', id: `bc547_be_${instance.instanceId}`, anodeNode: pinNetMap.b, cathodeNode: pinNetMap.e, forwardVoltage: 0.65, onResistance: 40, anodePinId: 'b', cathodePinId: 'e' },
      { kind: 'resistor', id: `bc547_ce_${instance.instanceId}`, nodeA: pinNetMap.c, nodeB: pinNetMap.e, resistance: on ? 3.5 : 1e8, pinAId: 'c', pinBId: 'e' },
    ];
  },
  getLiveReading: (runtime) => ({
    label: `Ic ${formatCurrent(Math.abs(runtime.pinCurrents.c ?? 0))}`,
    status: Math.abs(runtime.pinCurrents.c ?? 0) > 0.1 ? 'danger' : 'normal',
  }),
  renderSvg: () => (
    <g>
      {[21, 41, 61].map((x) => (
        <line key={x} x1={x} y1={48} x2={x} y2={76} stroke="#fb923c" strokeWidth={2.6} />
      ))}
      <path d="M 18 48 L 18 22 A 23 18 0 0 1 64 22 L 64 48 Z" fill="#18181b" stroke="#0f172a" strokeWidth={2.2} />
      <text x={41} y={35} textAnchor="middle" fill="#f8fafc" fontSize={8} fontWeight={800} fontFamily="JetBrains Mono, monospace">BC547</text>
      <text x={41} y={44} textAnchor="middle" fill="#fb923c" fontSize={6} fontFamily="JetBrains Mono, monospace">C · B · E</text>
    </g>
  ),
};
