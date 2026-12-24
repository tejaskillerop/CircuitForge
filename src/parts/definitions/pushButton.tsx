import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export interface PushButtonProps extends Record<string, unknown> {
  pressed: boolean;
}

export const pushButtonPart: PartDefinition<PushButtonProps> = {
  id: 'push-button',
  name: 'Push Button',
  category: 'input',
  description: '4-pin Omron B3F-style momentary tactile switch — click on the canvas to press or release.',
  pinoutNote:
    'Standard 6×6mm 4-pin tactile switch: Pins 1A & 1B (left pair) are internally shorted together; Pins 2A & 2B (right pair) are internally shorted together. Pressing closes the bridge across left and right pairs.',
  tags: ['button', 'switch', 'input', 'tactile', 'momentary', 'b3f'],
  width: 70,
  height: 60,
  defaultProps: {
    pressed: false,
  },
  propertySchema: [
    {
      key: 'pressed',
      label: 'Pressed State',
      type: 'boolean',
    },
  ],
  pins: [
    {
      id: 'a',
      name: 'Pin 1A (Left Top)',
      shortLabel: '1A',
      x: 0,
      y: 15,
      side: 'left',
      electricalType: 'passive',
    },
    {
      id: 'a2',
      name: 'Pin 1B (Left Bottom, bridged to 1A)',
      shortLabel: '1B',
      x: 0,
      y: 45,
      side: 'left',
      electricalType: 'passive',
      optional: true,
    },
    {
      id: 'b',
      name: 'Pin 2A (Right Top)',
      shortLabel: '2A',
      x: 70,
      y: 15,
      side: 'right',
      electricalType: 'passive',
    },
    {
      id: 'b2',
      name: 'Pin 2B (Right Bottom, bridged to 2A)',
      shortLabel: '2B',
      x: 70,
      y: 45,
      side: 'right',
      electricalType: 'passive',
      optional: true,
    },
  ],
  bomSpec: () => ({
    partName: '6mm Tactile Push Button (4-Pin)',
    partNumber: 'B3F-1000',
    valueLabel: 'SPST Momentary',
    category: 'Input',
    approxCostUsd: 0.12,
  }),
  onCanvasInteract: (instance, action) => {
    if (action.type === 'toggle') return { pressed: !instance.props.pressed };
    if (action.type === 'press') return { pressed: true };
    if (action.type === 'release') return { pressed: false };
    return undefined;
  },
  getElectricalElements: ({ instance, pinNetMap }) => [
    // Internal left & right tactile rail bridges
    {
      kind: 'resistor',
      id: `btn_rail_l_${instance.instanceId}`,
      nodeA: pinNetMap.a,
      nodeB: pinNetMap.a2,
      resistance: 0.01,
      pinAId: 'a',
      pinBId: 'a2',
    },
    {
      kind: 'resistor',
      id: `btn_rail_r_${instance.instanceId}`,
      nodeA: pinNetMap.b,
      nodeB: pinNetMap.b2,
      resistance: 0.01,
      pinAId: 'b',
      pinBId: 'b2',
    },
    // Momentary switch contact across left and right rails
    {
      kind: 'resistor',
      id: `btn_${instance.instanceId}`,
      nodeA: pinNetMap.a,
      nodeB: pinNetMap.b,
      resistance: instance.props.pressed ? 0.05 : 1_000_000_000,
      pinAId: 'a',
      pinBId: 'b',
    },
  ],
  getLiveReading: (runtime, props) => ({
    label: props.pressed ? `PRESSED • ${formatCurrent(Math.abs(runtime.pinCurrents.a ?? 0))}` : 'OPEN',
    status: 'normal',
  }),
  renderSvg: ({ instance }) => {
    const pressed = Boolean(instance.props.pressed);
    return (
      <g className="cursor-pointer">
        <line x1="0" y1="15" x2="14" y2="15" stroke="#cbd5e1" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="0" y1="45" x2="14" y2="45" stroke="#cbd5e1" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="56" y1="15" x2="70" y2="15" stroke="#cbd5e1" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="56" y1="45" x2="70" y2="45" stroke="#cbd5e1" strokeWidth="3.2" strokeLinecap="round" />
        <rect x="13" y="8" width="44" height="44" rx="10" fill="#e2e8f0" stroke="rgba(255,255,255,0.85)" strokeWidth="1.2" />
        <circle cx="20" cy="15" r="2.2" fill="#64748b" />
        <circle cx="50" cy="15" r="2.2" fill="#64748b" />
        <circle cx="20" cy="45" r="2.2" fill="#64748b" />
        <circle cx="50" cy="45" r="2.2" fill="#64748b" />
        <circle
          cx="35"
          cy="30"
          r={pressed ? 11.5 : 13}
          fill={pressed ? '#ff7a3d' : '#1e293b'}
          stroke={pressed ? '#fed7aa' : '#64748b'}
          strokeWidth="1.5"
        />
        <circle cx="32" cy="27" r="4" fill="rgba(255,255,255,0.28)" />
      </g>
    );
  },
};
