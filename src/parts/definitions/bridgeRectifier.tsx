import { PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export const bridgeRectifierPart: PartDefinition = {
  id: 'bridge-rectifier',
  name: 'Bridge Rectifier (DB107)',
  category: 'passive',
  description: '4-diode full-wave bridge rectifier (AC1, AC2 inputs to +DC and -DC outputs, ~1.4V drop).',
  pinoutNote: '4-pin DIP/KBP bridge rectifier: AC1 (~), AC2 (~) inputs; + (Pos) and - (Neg) DC outputs.',
  tags: ['bridge', 'rectifier', 'db107', 'diode', 'ac-dc'],
  width: 96,
  height: 74,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'ac1', name: 'AC Input 1 (~)', shortLabel: '~1', x: 0, y: 22, side: 'left', electricalType: 'passive' },
    { id: 'ac2', name: 'AC Input 2 (~)', shortLabel: '~2', x: 0, y: 52, side: 'left', electricalType: 'passive' },
    { id: 'pos', name: 'Rectified + Output', shortLabel: '+', x: 96, y: 22, side: 'right', electricalType: 'power' },
    { id: 'neg', name: 'Rectified - Output', shortLabel: '-', x: 96, y: 52, side: 'right', electricalType: 'ground' },
  ],
  bomSpec: () => ({
    partName: 'DB107 Full-Wave Bridge Rectifier',
    partNumber: 'DB107',
    valueLabel: '1A / 1000V',
    category: 'Passives',
    approxCostUsd: 0.25,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'diode', id: `br1_${instance.instanceId}`, anodeNode: pinNetMap.ac1, cathodeNode: pinNetMap.pos, forwardVoltage: 0.7, onResistance: 0.5, anodePinId: 'ac1', cathodePinId: 'pos' },
    { kind: 'diode', id: `br2_${instance.instanceId}`, anodeNode: pinNetMap.ac2, cathodeNode: pinNetMap.pos, forwardVoltage: 0.7, onResistance: 0.5, anodePinId: 'ac2', cathodePinId: 'pos' },
    { kind: 'diode', id: `br3_${instance.instanceId}`, anodeNode: pinNetMap.neg, cathodeNode: pinNetMap.ac1, forwardVoltage: 0.7, onResistance: 0.5, anodePinId: 'neg', cathodePinId: 'ac1' },
    { kind: 'diode', id: `br4_${instance.instanceId}`, anodeNode: pinNetMap.neg, cathodeNode: pinNetMap.ac2, forwardVoltage: 0.7, onResistance: 0.5, anodePinId: 'neg', cathodePinId: 'ac2' },
  ],
  getLiveReading: (runtime) => ({
    label: `DC Out ${formatVoltage((runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0))}`,
    status: 'normal',
  }),
  renderSvg: () => (
    <g>
      <rect x={16} y={8} width={64} height={58} rx={6} fill="#1e2430" stroke="#0f172a" strokeWidth={2.2} />
      <text x={48} y={35} textAnchor="middle" fill="#f8fafc" fontSize={8.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">DB107</text>
      <text x={48} y={48} textAnchor="middle" fill="#fb923c" fontSize={7} fontFamily="JetBrains Mono, monospace">~ → ±DC</text>
    </g>
  ),
};
