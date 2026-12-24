import { PartDefinition } from '../types';

export interface ReedProps extends Record<string, unknown> {
  magnetNear: boolean;
}

export const reedSwitchPart: PartDefinition<ReedProps> = {
  id: 'reed-switch',
  name: 'Magnetic Reed Switch',
  category: 'input',
  description: 'Glass-encapsulated magnetic reed contact — closes cleanly when a magnet is nearby.',
  pinoutNote: '2-pin non-polarized normally-open (NO) magnetic reed switch.',
  tags: ['reed', 'magnet', 'magnetic', 'switch', 'door sensor', 'input'],
  width: 96,
  height: 44,
  defaultProps: { magnetNear: false },
  propertySchema: [{ key: 'magnetNear', label: 'Magnet Near (Closed)', type: 'boolean' }],
  pins: [
    { id: 'a', name: 'Contact A', shortLabel: 'A', x: 0, y: 22, side: 'left', electricalType: 'passive' },
    { id: 'b', name: 'Contact B', shortLabel: 'B', x: 96, y: 22, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: () => ({
    partName: 'Magnetic Reed Switch (Normally Open)',
    partNumber: 'MKA-14103',
    valueLabel: 'NO Glass Capsule',
    category: 'Switches & Inputs',
    approxCostUsd: 0.35,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `reed_${instance.instanceId}`, nodeA: pinNetMap.a, nodeB: pinNetMap.b, resistance: instance.props.magnetNear ? 0.1 : 1e8, pinAId: 'a', pinBId: 'b' },
  ],
  getLiveReading: (_r, props) => ({ label: props.magnetNear ? 'CLOSED (Magnet)' : 'OPEN', status: 'normal' }),
  renderSvg: ({ instance }) => (
    <g>
      <line x1={0} y1={22} x2={22} y2={22} stroke="#fb923c" strokeWidth={2.8} />
      <line x1={74} y1={22} x2={96} y2={22} stroke="#fb923c" strokeWidth={2.8} />
      <rect x={22} y={11} width={52} height={22} rx={9} fill="rgba(148,163,184,0.28)" stroke="#0f172a" strokeWidth={2} />
      <line x1={26} y1={22} x2={48} y2={instance.props.magnetNear ? 22 : 17} stroke="#facc15" strokeWidth={2} />
      <line x1={48} y1={22} x2={70} y2={22} stroke="#facc15" strokeWidth={2} />
    </g>
  ),
};
