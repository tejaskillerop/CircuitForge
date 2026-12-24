import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export const ferriteBeadPart: PartDefinition = {
  id: 'ferrite-bead',
  name: 'Ferrite Bead',
  category: 'passive',
  description: 'High-frequency EMI noise suppressor bead (near 0Ω at DC, blocks MHz noise).',
  pinoutNote: '2-pin non-polarized axial ferrite bead (0.05Ω DC resistance).',
  tags: ['ferrite', 'bead', 'emi', 'filter', 'passive'],
  width: 88,
  height: 44,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'a', name: 'Lead A', shortLabel: 'A', x: 0, y: 22, side: 'left', electricalType: 'passive' },
    { id: 'b', name: 'Lead B', shortLabel: 'B', x: 88, y: 22, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: () => ({
    partName: 'Axial Ferrite Bead EMI Suppressor',
    partNumber: 'FB-600R-100MHZ',
    valueLabel: '600Ω @ 100MHz',
    category: 'Passives',
    approxCostUsd: 0.12,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `fb_${instance.instanceId}`, nodeA: pinNetMap.a, nodeB: pinNetMap.b, resistance: 0.05, pinAId: 'a', pinBId: 'b' },
  ],
  getLiveReading: (runtime) => ({
    label: `DC Pass • ${formatCurrent(Math.abs(runtime.pinCurrents.a ?? 0))}`,
    status: 'normal',
  }),
  renderSvg: () => (
    <g>
      <line x1={0} y1={22} x2={22} y2={22} stroke="#fb923c" strokeWidth={2.8} />
      <line x1={66} y1={22} x2={88} y2={22} stroke="#fb923c" strokeWidth={2.8} />
      <rect x={22} y={10} width={44} height={24} rx={4} fill="#334155" stroke="#0f172a" strokeWidth={2.2} />
      <text x={44} y={25} textAnchor="middle" fill="#e2e8f0" fontSize={7.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">FB</text>
    </g>
  ),
};
