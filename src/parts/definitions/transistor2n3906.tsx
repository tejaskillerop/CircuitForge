import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export const transistor2n3906Part: PartDefinition = {
  id: 'transistor-2n3906',
  name: '2N3906 PNP Transistor',
  category: 'ic',
  description: '2N3906 complementary PNP switching transistor (TO-92 E-B-C, conducts when Base < Emitter - 0.6V).',
  pinoutNote: 'ON Semi 2N3906 TO-92 flat-face front view (left-to-right): 1 = Emitter (E), 2 = Base (B), 3 = Collector (C).',
  tags: ['2n3906', 'pnp', 'transistor', 'bjt', 'to-92'],
  width: 82,
  height: 76,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'e', name: 'Pin 1: Emitter (E)', shortLabel: 'E', x: 21, y: 76, side: 'bottom', electricalType: 'passive' },
    { id: 'b', name: 'Pin 2: Base (B)', shortLabel: 'B', x: 41, y: 76, side: 'bottom', electricalType: 'passive', requiresSeriesResistor: true },
    { id: 'c', name: 'Pin 3: Collector (C)', shortLabel: 'C', x: 61, y: 76, side: 'bottom', electricalType: 'passive', maxCurrentMa: 200 },
  ],
  bomSpec: () => ({
    partName: '2N3906 PNP Transistor (TO-92)',
    partNumber: '2N3906',
    valueLabel: '-40V / -200mA (E-B-C)',
    category: 'Transistors & Power',
    approxCostUsd: 0.08,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const veb = (runtime.pinVoltages.e ?? 0) - (runtime.pinVoltages.b ?? 0);
    return [
      { kind: 'diode', id: `3906_eb_${instance.instanceId}`, anodeNode: pinNetMap.e, cathodeNode: pinNetMap.b, forwardVoltage: 0.65, onResistance: 35, anodePinId: 'e', cathodePinId: 'b' },
      { kind: 'resistor', id: `3906_ec_${instance.instanceId}`, nodeA: pinNetMap.e, nodeB: pinNetMap.c, resistance: veb >= 0.6 ? 2.5 : 1e8, pinAId: 'e', pinBId: 'c' },
    ];
  },
  getLiveReading: (runtime) => ({
    label: `PNP Ic ${formatCurrent(Math.abs(runtime.pinCurrents.c ?? 0))}`,
    status: Math.abs(runtime.pinCurrents.c ?? 0) > 0.2 ? 'danger' : 'normal',
  }),
  renderSvg: () => (
    <g>
      {[21, 41, 61].map((x) => (
        <line key={x} x1={x} y1={48} x2={x} y2={76} stroke="#fb923c" strokeWidth={2.6} />
      ))}
      <path d="M 18 48 L 18 22 A 23 18 0 0 1 64 22 L 64 48 Z" fill="#1e293b" stroke="#0f172a" strokeWidth={2.2} />
      <text x={41} y={35} textAnchor="middle" fill="#f8fafc" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">2N3906</text>
      <text x={41} y={44} textAnchor="middle" fill="#f472b6" fontSize={6} fontFamily="JetBrains Mono, monospace">PNP E·B·C</text>
    </g>
  ),
};
