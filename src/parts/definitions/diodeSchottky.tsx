import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export const diodeSchottkyPart: PartDefinition = {
  id: 'diode-schottky',
  name: '1N5819 Schottky Diode',
  category: 'passive',
  description: 'Low forward-voltage Schottky barrier rectifier diode (Vf ≈ 0.32V, 1A, 40V).',
  pinoutNote: '2-pin DO-41 axial package: silver band marks Cathode (-).',
  tags: ['diode', 'schottky', '1n5819', 'low drop', 'rectifier'],
  width: 92,
  height: 44,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'anode', name: 'Anode (+)', shortLabel: 'A', x: 0, y: 22, side: 'left', electricalType: 'passive' },
    { id: 'cathode', name: 'Cathode (-)', shortLabel: 'K', x: 92, y: 22, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: () => ({
    partName: '1N5819 Schottky Diode (DO-41)',
    partNumber: '1N5819',
    valueLabel: '40V / 1A (Vf ~0.32V)',
    category: 'Passives',
    approxCostUsd: 0.08,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'diode', id: `dsch_${instance.instanceId}`, anodeNode: pinNetMap.anode, cathodeNode: pinNetMap.cathode, forwardVoltage: 0.32, onResistance: 0.4, anodePinId: 'anode', cathodePinId: 'cathode' },
  ],
  getLiveReading: (runtime) => ({
    label: `Schottky • ${formatCurrent(Math.abs(runtime.pinCurrents.anode ?? 0))}`,
    status: 'normal',
  }),
  renderSvg: () => (
    <g>
      <line x1={0} y1={22} x2={22} y2={22} stroke="#fb923c" strokeWidth={2.8} />
      <line x1={70} y1={22} x2={92} y2={22} stroke="#fb923c" strokeWidth={2.8} />
      <rect x={22} y={11} width={48} height={22} rx={4} fill="#18181b" stroke="#0f172a" strokeWidth={2} />
      <rect x={58} y={11} width={7} height={22} fill="#facc15" />
      <text x={39} y={25} textAnchor="middle" fill="#f8fafc" fontSize={6.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">5819</text>
    </g>
  ),
};
