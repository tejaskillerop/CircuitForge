import { PartDefinition } from '../types';

export interface LimitProps extends Record<string, unknown> {
  pressed: boolean;
}

export const limitSwitchPart: PartDefinition<LimitProps> = {
  id: 'limit-switch',
  name: 'Micro Limit Switch (SPDT)',
  category: 'input',
  description: 'Snap-action lever microswitch for 3D printers/CNC endstops (COM, NO, NC).',
  pinoutNote: 'KW11/V-156 SPDT microswitch: COM, NO (Normally Open), NC (Normally Closed).',
  tags: ['limit switch', 'endstop', 'microswitch', 'spdt', 'cnc', 'input'],
  width: 92,
  height: 70,
  defaultProps: { pressed: false },
  propertySchema: [{ key: 'pressed', label: 'Lever Pressed', type: 'boolean' }],
  pins: [
    { id: 'com', name: 'COM (Common)', shortLabel: 'COM', x: 22, y: 70, side: 'bottom', electricalType: 'passive' },
    { id: 'no', name: 'NO (Normally Open)', shortLabel: 'NO', x: 46, y: 70, side: 'bottom', electricalType: 'passive' },
    { id: 'nc', name: 'NC (Normally Closed)', shortLabel: 'NC', x: 70, y: 70, side: 'bottom', electricalType: 'passive' },
  ],
  bomSpec: () => ({
    partName: 'SPDT Lever Micro Limit Switch',
    partNumber: 'KW11-3Z',
    valueLabel: '5A / 250V SPDT',
    category: 'Switches & Inputs',
    approxCostUsd: 0.45,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `lim_no_${instance.instanceId}`, nodeA: pinNetMap.com, nodeB: pinNetMap.no, resistance: instance.props.pressed ? 0.05 : 1e8, pinAId: 'com', pinBId: 'no' },
    { kind: 'resistor', id: `lim_nc_${instance.instanceId}`, nodeA: pinNetMap.com, nodeB: pinNetMap.nc, resistance: instance.props.pressed ? 1e8 : 0.05, pinAId: 'com', pinBId: 'nc' },
  ],
  getLiveReading: (_r, props) => ({ label: props.pressed ? 'TRIGGERED (NO)' : 'REST (NC)', status: 'normal' }),
  renderSvg: ({ instance }) => (
    <g>
      {[22, 46, 70].map((x) => (
        <line key={x} x1={x} y1={50} x2={x} y2={70} stroke="#fb923c" strokeWidth={2.6} />
      ))}
      <rect x={16} y={22} width={60} height={28} rx={4} fill="#1e2430" stroke="#0f172a" strokeWidth={2.2} />
      <line x1={22} y1={22} x2={72} y2={instance.props.pressed ? 20 : 10} stroke="#cbd5e1" strokeWidth={3} strokeLinecap="round" />
      <circle cx={40} cy={17} r={3.5} fill="#dc2626" />
    </g>
  ),
};
