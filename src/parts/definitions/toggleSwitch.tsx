import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export interface ToggleSwitchProps extends Record<string, unknown> {
  closed: boolean;
}

export const toggleSwitchPart: PartDefinition<ToggleSwitchProps> = {
  id: 'toggle-switch',
  name: 'Toggle Switch',
  category: 'input',
  description: '3-pin SPDT latching slide/toggle switch — click to flip between NO (pin 1) and NC (pin 3).',
  pinoutNote:
    'Standard 3-pin SPDT switch pinout: Pin 1 (NO / Switched B), Pin 2 (Center Common COM / A), Pin 3 (Normally Closed NC). Connecting Common (pin 2) and NO (pin 1) acts as an ON/OFF SPST switch.',
  tags: ['switch', 'toggle', 'spdt', 'spst', 'input'],
  model3d: { kind: 'toggle-switch' },
  width: 70,
  height: 55,
  defaultProps: {
    closed: true,
  },
  propertySchema: [
    {
      key: 'closed',
      label: 'Switch Throws to NO (ON)',
      type: 'boolean',
    },
  ],
  pins: [
    {
      id: 'b',
      name: 'Pin 1: Normally Open (NO)',
      shortLabel: 'NO',
      x: 15,
      y: 55,
      side: 'bottom',
      electricalType: 'passive',
    },
    {
      id: 'a',
      name: 'Pin 2: Common (COM)',
      shortLabel: 'COM',
      x: 35,
      y: 55,
      side: 'bottom',
      electricalType: 'passive',
    },
    {
      id: 'nc',
      name: 'Pin 3: Normally Closed (NC)',
      shortLabel: 'NC',
      x: 55,
      y: 55,
      side: 'bottom',
      electricalType: 'passive',
      optional: true,
    },
  ],
  bomSpec: () => ({
    partName: 'SPDT Mini Toggle Switch (3-Pin)',
    partNumber: 'MTS-102',
    valueLabel: 'Latching SPDT',
    category: 'Input',
    approxCostUsd: 0.5,
  }),
  onCanvasInteract: (instance, action) => {
    if (action.type === 'toggle') return { closed: !instance.props.closed };
    return undefined;
  },
  getElectricalElements: ({ instance, pinNetMap }) => {
    const closedToNo = Boolean(instance.props.closed);
    return [
      {
        kind: 'resistor',
        id: `sw_no_${instance.instanceId}`,
        nodeA: pinNetMap.a,
        nodeB: pinNetMap.b,
        resistance: closedToNo ? 0.05 : 1_000_000_000,
        pinAId: 'a',
        pinBId: 'b',
      },
      {
        kind: 'resistor',
        id: `sw_nc_${instance.instanceId}`,
        nodeA: pinNetMap.a,
        nodeB: pinNetMap.nc,
        resistance: closedToNo ? 1_000_000_000 : 0.05,
        pinAId: 'a',
        pinBId: 'nc',
      },
    ];
  },
  getLiveReading: (runtime, props) => ({
    label: props.closed ? `NO • ${formatCurrent(Math.abs(runtime.pinCurrents.a ?? 0))}` : 'NC',
    status: 'normal',
  }),
  renderSvg: ({ instance }) => {
    const closed = Boolean(instance.props.closed);
    return (
      <g className="cursor-pointer">
        {[15, 35, 55].map((x, idx) => (
          <g key={x}>
            <line x1={x} y1="37" x2={x} y2="55" stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
            <line x1={x} y1="37" x2={x} y2="55" stroke={idx === 1 ? '#ff7a3d' : '#cbd5e1'} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        ))}
        {/* Matte Blue MTS-102 Switch Housing + Chrome Hex Nut & Bat Handle */}
        <rect x="7" y="13" width="56" height="27" rx="4" fill="#1d4ed8" stroke="#0b0e14" strokeWidth="2.4" />
        <rect x="26" y="8" width="18" height="7" rx="1.5" fill="#94a3b8" stroke="#0b0e14" strokeWidth="1.5" />
        {/* Tilting Chrome Bat Lever */}
        <line
          x1="35"
          y1="14"
          x2={closed ? 20 : 50}
          y2="2"
          stroke="#0b0e14"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <line
          x1="35"
          y1="14"
          x2={closed ? 20 : 50}
          y2="2"
          stroke={closed ? '#ff7a3d' : '#cbd5e1'}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx={closed ? 20 : 50} cy="2" r="2.6" fill="#f8fafc" stroke="#0b0e14" strokeWidth="1.2" />
        <text x="15" y="49" textAnchor="middle" fill="#cbd5e1" fontSize="5.8" fontWeight="800" fontFamily="JetBrains Mono, monospace">NO</text>
        <text x="35" y="49" textAnchor="middle" fill="#fdba74" fontSize="5.8" fontWeight="800" fontFamily="JetBrains Mono, monospace">COM</text>
        <text x="55" y="49" textAnchor="middle" fill="#94a3b8" fontSize="5.8" fontWeight="800" fontFamily="JetBrains Mono, monospace">NC</text>
      </g>
    );
  },
};
