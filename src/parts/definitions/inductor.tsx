import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export interface InductorProps extends Record<string, unknown> {
  inductanceMh: number;
  dcResistance: number;
}

export const inductorPart: PartDefinition<InductorProps> = {
  id: 'inductor',
  name: 'Inductor',
  category: 'passive',
  description: 'Stores energy in a magnetic field and opposes sudden current changes.',
  pinoutNote: 'Non-polarized 2-terminal wire-wound choke coil. Add a flyback diode (1N4007) across inductive loads switched by transistors.',
  tags: ['inductor', 'coil', 'choke', 'passive', 'henry'],
  width: 90,
  height: 50,
  defaultProps: {
    inductanceMh: 10,
    dcResistance: 2,
  },
  propertySchema: [
    {
      key: 'inductanceMh',
      label: 'Inductance',
      type: 'number',
      unit: 'mH',
      min: 0.1,
      max: 1000,
      step: 1,
    },
    {
      key: 'dcResistance',
      label: 'Coil DCR',
      type: 'number',
      unit: 'Ω',
      min: 0.1,
      max: 100,
      step: 0.5,
    },
  ],
  pins: [
    {
      id: 'a',
      name: 'Coil Terminal A',
      x: 0,
      y: 30,
      side: 'left',
      electricalType: 'passive',
      isInductiveLoad: true,
    },
    {
      id: 'b',
      name: 'Coil Terminal B',
      x: 90,
      y: 30,
      side: 'right',
      electricalType: 'passive',
    },
  ],
  bomSpec: (props) => ({
    partName: `Inductor ${props.inductanceMh}mH`,
    partNumber: `RLB-${props.inductanceMh}MH`,
    valueLabel: `${props.inductanceMh}mH`,
    category: 'Passive',
    approxCostUsd: 0.35,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    {
      kind: 'inductor',
      id: `ind_${instance.instanceId}`,
      nodeA: pinNetMap.a,
      nodeB: pinNetMap.b,
      inductance: Number(instance.props.inductanceMh ?? 10) * 1e-3,
      dcResistance: Number(instance.props.dcResistance ?? 2),
      pinAId: 'a',
      pinBId: 'b',
    },
  ],
  getLiveReading: (runtime, props) => {
    const i = Math.abs(runtime.pinCurrents.a ?? 0);
    return {
      label: `${props.inductanceMh}mH • ${formatCurrent(i)}`,
      status: i > 0.5 ? 'warning' : 'normal',
    };
  },
  renderSvg: ({ instance }) => (
    <g>
      <line x1="0" y1="30" x2="18" y2="30" stroke="#cbd5e1" strokeWidth="3.2" strokeLinecap="round" />
      <line x1="72" y1="30" x2="90" y2="30" stroke="#cbd5e1" strokeWidth="3.2" strokeLinecap="round" />
      <rect x="14" y="10" width="62" height="32" rx="12" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
      <path
        d="M 18 30 C 18 14, 32 14, 32 30 C 32 14, 46 14, 46 30 C 46 14, 60 14, 60 30 C 60 14, 72 14, 72 30"
        fill="none"
        stroke="#ea580c"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M 18 30 C 18 14, 32 14, 32 30 C 32 14, 46 14, 46 30 C 46 14, 60 14, 60 30 C 60 14, 72 14, 72 30"
        fill="none"
        stroke="#fdba74"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <text x="45" y="45" textAnchor="middle" fill="#7c2d12" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
        {instance.props.inductanceMh}mH
      </text>
    </g>
  ),
};
