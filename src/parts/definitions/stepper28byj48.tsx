import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

const PINS = buildSingleRowPins(
  [
    { id: 'in1', name: 'Pin 1: Blue Coil A+', shortLabel: 'A+', type: 'passive', isInductiveLoad: true },
    { id: 'in2', name: 'Pin 2: Pink Coil B+', shortLabel: 'B+', type: 'passive', isInductiveLoad: true },
    { id: 'in3', name: 'Pin 3: Yellow Coil A-', shortLabel: 'A-', type: 'passive', isInductiveLoad: true },
    { id: 'in4', name: 'Pin 4: Orange Coil B-', shortLabel: 'B-', type: 'passive', isInductiveLoad: true },
    { id: 'com', name: 'Pin 5: Red Common (+5V)', shortLabel: '+5V', type: 'power', maxV: 5.5, optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 90, startOffset: 16, pitch: 20 }
);

export const stepper28byj48Part: PartDefinition = {
  id: 'stepper-28byj48',
  name: '28BYJ-48 Unipolar Stepper',
  category: 'output',
  description: '5V geared unipolar stepper motor (pair with ULN2003 driver; 2048 steps/rev).',
  pinoutNote: '28BYJ-48 5-wire JST-XH connector: Blue, Pink, Yellow, Orange (coils), Red (+5V common). Simplified model.',
  tags: ['stepper', '28byj-48', 'uln2003', 'motor', 'geared'],
  width: 112,
  height: 90,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: '28BYJ-48 5V Unipolar Stepper Motor',
    partNumber: '28BYJ-48-5V',
    valueLabel: '5V Unipolar (w/ ULN2003)',
    category: 'Motors & Actuators',
    approxCostUsd: 2.2,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `st28_a_${instance.instanceId}`, nodeA: pinNetMap.com, nodeB: pinNetMap.in1, resistance: 50, pinAId: 'com', pinBId: 'in1' },
    { kind: 'resistor', id: `st28_b_${instance.instanceId}`, nodeA: pinNetMap.com, nodeB: pinNetMap.in2, resistance: 50, pinAId: 'com', pinBId: 'in2' },
  ],
  getLiveReading: () => ({ label: '28BYJ-48 5V', status: 'normal' }),
  renderSvg: () => (
    <g>
      <circle cx={56} cy={40} r={28} fill="#94a3b8" stroke="#0f172a" strokeWidth={2.4} />
      <circle cx={56} cy={40} r={10} fill="#facc15" stroke="#0f172a" strokeWidth={1.6} />
      <text x={56} y={62} textAnchor="middle" fill="#0f172a" fontSize={6.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">28BYJ-48</text>
    </g>
  ),
};
