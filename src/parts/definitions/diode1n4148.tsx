import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export const diode1n4148Part: PartDefinition = {
  id: 'diode-1n4148',
  name: '1N4148 Signal Diode',
  category: 'passive',
  description: 'Fast switching silicon signal diode (Vf ≈ 0.7V, 200 mA continuous, 4 ns recovery).',
  pinoutNote: '2-pin DO-35 glass package: black cathode band marks Pin 2 (Cathode).',
  tags: ['diode', '1n4148', 'signal', 'fast', 'switching'],
  width: 92,
  height: 44,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'anode', name: 'Anode (+)', shortLabel: 'A', x: 0, y: 22, side: 'left', electricalType: 'passive' },
    { id: 'cathode', name: 'Cathode (-)', shortLabel: 'K', x: 92, y: 22, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: () => ({
    partName: '1N4148 Fast Switching Diode (DO-35)',
    partNumber: '1N4148',
    valueLabel: '100V / 200mA',
    category: 'Passives',
    approxCostUsd: 0.04,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'diode', id: `d4148_${instance.instanceId}`, anodeNode: pinNetMap.anode, cathodeNode: pinNetMap.cathode, forwardVoltage: 0.7, onResistance: 1.5, anodePinId: 'anode', cathodePinId: 'cathode' },
  ],
  getLiveReading: (runtime) => ({
    label: `1N4148 • ${formatCurrent(Math.abs(runtime.pinCurrents.anode ?? 0))}`,
    status: Math.abs(runtime.pinCurrents.anode ?? 0) > 0.25 ? 'danger' : 'normal',
  }),
  renderSvg: () => (
    <g>
      <line x1={0} y1={22} x2={22} y2={22} stroke="#fb923c" strokeWidth={2.8} />
      <line x1={70} y1={22} x2={92} y2={22} stroke="#fb923c" strokeWidth={2.8} />
      <rect x={22} y={12} width={48} height={20} rx={4} fill="#ea580c" stroke="#0f172a" strokeWidth={2} />
      <rect x={58} y={12} width={7} height={20} fill="#0f172a" />
      <text x={39} y={25} textAnchor="middle" fill="#fff" fontSize={6.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">4148</text>
    </g>
  ),
};
