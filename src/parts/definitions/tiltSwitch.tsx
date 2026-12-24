import { PartDefinition } from '../types';

export interface TiltProps extends Record<string, unknown> {
  tilted: boolean;
}

export const tiltSwitchPart: PartDefinition<TiltProps> = {
  id: 'tilt-switch',
  name: 'Ball Tilt Switch (SW-520D)',
  category: 'input',
  description: 'Metal rolling-ball orientation switch — conducts upright, opens when tilted.',
  pinoutNote: '2-pin non-polarized SW-520D rolling-ball tilt switch.',
  tags: ['tilt', 'sw-520d', 'ball', 'orientation', 'switch', 'input'],
  width: 88,
  height: 48,
  defaultProps: { tilted: false },
  propertySchema: [{ key: 'tilted', label: 'Tilted (Open Circuit)', type: 'boolean' }],
  pins: [
    { id: 'a', name: 'Lead A', shortLabel: 'A', x: 0, y: 24, side: 'left', electricalType: 'passive' },
    { id: 'b', name: 'Lead B', shortLabel: 'B', x: 88, y: 24, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: () => ({
    partName: 'SW-520D Ball Tilt Sensor Switch',
    partNumber: 'SW-520D',
    valueLabel: '12V / 20mA',
    category: 'Switches & Inputs',
    approxCostUsd: 0.2,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `tilt_${instance.instanceId}`, nodeA: pinNetMap.a, nodeB: pinNetMap.b, resistance: instance.props.tilted ? 1e8 : 0.2, pinAId: 'a', pinBId: 'b' },
  ],
  getLiveReading: (_r, props) => ({ label: props.tilted ? 'TILTED (OPEN)' : 'UPRIGHT (CLOSED)', status: 'normal' }),
  renderSvg: ({ instance }) => (
    <g>
      <line x1={0} y1={24} x2={24} y2={24} stroke="#fb923c" strokeWidth={2.8} />
      <line x1={64} y1={24} x2={88} y2={24} stroke="#fb923c" strokeWidth={2.8} />
      <rect x={24} y={12} width={40} height={24} rx={5} fill="#18181b" stroke="#0f172a" strokeWidth={2.2} />
      <circle cx={instance.props.tilted ? 52 : 36} cy={24} r={5} fill="#cbd5e1" />
    </g>
  ),
};
