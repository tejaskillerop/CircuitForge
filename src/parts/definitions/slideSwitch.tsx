import { PartDefinition } from '../types';

export interface SlideSwitchProps extends Record<string, unknown> {
  position: 'left' | 'right';
}

export const slideSwitchPart: PartDefinition<SlideSwitchProps> = {
  id: 'slide-switch',
  name: 'SPDT Slide Switch',
  category: 'input',
  description: '3-pin miniature PCB SPDT slide switch (SS12D00: Common connects to A or B).',
  pinoutNote: '3-pin SPDT slide switch: Pin 1 (A), Pin 2 (COM center), Pin 3 (B).',
  tags: ['switch', 'slide', 'spdt', 'input'],
  model3d: { kind: 'slide-switch' },
  width: 82,
  height: 62,
  defaultProps: { position: 'left' },
  propertySchema: [
    {
      key: 'position',
      label: 'Slider Position',
      type: 'select',
      options: [
        { label: 'Left (COM ↔ A)', value: 'left' },
        { label: 'Right (COM ↔ B)', value: 'right' },
      ],
    },
  ],
  pins: [
    { id: 'a', name: 'Pin 1 (Throw A)', shortLabel: 'A', x: 21, y: 62, side: 'bottom', electricalType: 'passive' },
    { id: 'com', name: 'Pin 2 (Common)', shortLabel: 'COM', x: 41, y: 62, side: 'bottom', electricalType: 'passive' },
    { id: 'b', name: 'Pin 3 (Throw B)', shortLabel: 'B', x: 61, y: 62, side: 'bottom', electricalType: 'passive' },
  ],
  bomSpec: () => ({
    partName: 'SPDT Mini PCB Slide Switch',
    partNumber: 'SS12D00G3',
    valueLabel: '50V / 0.5A SPDT',
    category: 'Switches & Inputs',
    approxCostUsd: 0.15,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const isLeft = instance.props.position !== 'right';
    return [
      { kind: 'resistor', id: `sw_a_${instance.instanceId}`, nodeA: pinNetMap.com, nodeB: pinNetMap.a, resistance: isLeft ? 0.05 : 1e8, pinAId: 'com', pinBId: 'a' },
      { kind: 'resistor', id: `sw_b_${instance.instanceId}`, nodeA: pinNetMap.com, nodeB: pinNetMap.b, resistance: isLeft ? 1e8 : 0.05, pinAId: 'com', pinBId: 'b' },
    ];
  },
  getLiveReading: (_r, props) => ({ label: props.position === 'right' ? 'COM ↔ B' : 'COM ↔ A', status: 'normal' }),
  renderSvg: ({ instance }) => {
    const isLeft = instance.props.position !== 'right';
    return (
      <g>
        {[21, 41, 61].map((x) => (
          <line key={x} x1={x} y1={42} x2={x} y2={62} stroke="#fb923c" strokeWidth={2.8} />
        ))}
        <rect x={12} y={14} width={58} height={28} rx={4} fill="#334155" stroke="#0f172a" strokeWidth={2.2} />
        <rect x={20} y={21} width={42} height={14} rx={2} fill="#0f172a" />
        <rect x={isLeft ? 22 : 44} y={19} width={16} height={18} rx={2} fill="#fb923c" stroke="#0f172a" strokeWidth={1.5} />
      </g>
    );
  },
};
