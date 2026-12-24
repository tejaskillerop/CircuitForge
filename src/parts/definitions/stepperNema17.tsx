import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

const PINS = buildSingleRowPins(
  [
    { id: 'a1', name: 'Coil A+ (1A)', shortLabel: 'A1', type: 'passive', isInductiveLoad: true },
    { id: 'a2', name: 'Coil A- (1B)', shortLabel: 'A2', type: 'passive', isInductiveLoad: true },
    { id: 'b1', name: 'Coil B+ (2A)', shortLabel: 'B1', type: 'passive', isInductiveLoad: true },
    { id: 'b2', name: 'Coil B- (2B)', shortLabel: 'B2', type: 'passive', isInductiveLoad: true },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 96, startOffset: 20, pitch: 22 }
);

export const stepperNema17Part: PartDefinition = {
  id: 'stepper-nema17',
  name: 'NEMA 17 Bipolar Stepper',
  category: 'output',
  description: '200 steps/rev (1.8°) high-torque 4-wire bipolar stepper motor (drive with A4988/DRV8825).',
  pinoutNote: '4-wire bipolar NEMA 17: Phase A (A1, A2) and Phase B (B1, B2). ~2Ω/phase.',
  tags: ['nema17', 'stepper', 'bipolar', '3d printer', 'cnc', 'motor'],
  width: 108,
  height: 96,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'NEMA 17 Bipolar Stepper Motor (1.8°/Step)',
    partNumber: '17HS4401',
    valueLabel: '1.7A/Phase (Drive w/ A4988)',
    category: 'Motors & Actuators',
    approxCostUsd: 11.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `n17_a_${instance.instanceId}`, nodeA: pinNetMap.a1, nodeB: pinNetMap.a2, resistance: 2.2, pinAId: 'a1', pinBId: 'a2' },
    { kind: 'resistor', id: `n17_b_${instance.instanceId}`, nodeA: pinNetMap.b1, nodeB: pinNetMap.b2, resistance: 2.2, pinAId: 'b1', pinBId: 'b2' },
  ],
  getLiveReading: () => ({ label: 'NEMA17 2-Phase', status: 'normal' }),
  renderSvg: () => (
    <g>
      <rect x={16} y={8} width={76} height={72} rx={8} fill="#1e2430" stroke="#0f172a" strokeWidth={2.4} />
      <circle cx={54} cy={44} r={22} fill="#334155" stroke="#0f172a" strokeWidth={1.8} />
      <circle cx={54} cy={44} r={7} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
      <text x={54} y={73} textAnchor="middle" fill="#fb923c" fontSize={7} fontWeight={800} fontFamily="JetBrains Mono, monospace">NEMA17</text>
    </g>
  ),
};
