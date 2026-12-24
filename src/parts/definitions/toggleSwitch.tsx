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
        <line x1="15" y1="38" x2="15" y2="55" stroke="#cbd5e1" strokeWidth="2.8" strokeLinecap="round" />
        <line x1="35" y1="38" x2="35" y2="55" stroke="#ff7a3d" strokeWidth="2.8" strokeLinecap="round" />
        <line x1="55" y1="38" x2="55" y2="55" stroke="#94a3b8" strokeWidth="2.8" strokeLinecap="round" />
        <rect x="8" y="6" width="54" height="34" rx="12" fill="#1e293b" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
        <rect
          x="15"
          y="13"
          width="40"
          height="19"
          rx="9.5"
          fill={closed ? 'rgba(255, 122, 61, 0.75)' : 'rgba(148, 163, 184, 0.35)'}
        />
        <circle
          cx={closed ? 25 : 45}
          cy="22.5"
          r="7.5"
          fill="#f8fafc"
          stroke="rgba(255,255,255,0.9)"
          strokeWidth="1"
        />
        <text x="15" y="49" textAnchor="middle" fill="#cbd5e1" fontSize="5.8" fontFamily="JetBrains Mono, monospace">NO</text>
        <text x="35" y="49" textAnchor="middle" fill="#fdba74" fontSize="5.8" fontFamily="JetBrains Mono, monospace">COM</text>
        <text x="55" y="49" textAnchor="middle" fill="#94a3b8" fontSize="5.8" fontFamily="JetBrains Mono, monospace">NC</text>
      </g>
    );
  },
};
