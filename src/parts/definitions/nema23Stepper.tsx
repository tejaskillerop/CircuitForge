import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'a_plus', name: 'A+ Coil Phase A+', shortLabel: 'A+', type: 'passive', optional: false },
    { id: 'a_minus', name: 'A- Coil Phase A-', shortLabel: 'A-', type: 'passive', optional: false },
    { id: 'b_plus', name: 'B+ Coil Phase B+', shortLabel: 'B+', type: 'passive', optional: false },
    { id: 'b_minus', name: 'B- Coil Phase B-', shortLabel: 'B-', type: 'passive', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 96, startOffset: 22, pitch: 24 }
);

export const nema23StepperPart: PartDefinition = {
  id: 'nema23-stepper',
  name: 'NEMA 23 High-Torque Bipolar Stepper',
  category: 'output',
  subcategory: 'Motors & Actuators',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.omc-stepperonline.com/nema-23-bipolar-stepper-motor',
  description: '57mm industrial 1.8°/step 2.8A bipolar stepper motor with dual copper coil windings (A/B).',
  pinoutNote: 'Datasheet Ref: NEMA 23 4-Wire Bipolar (A+, A-, B+, B-). Always drive via high-current stepper driver (TB6600/DM542).',
  tags: ['nema23', 'stepper', 'motor', 'cnc', 'bipolar', 'high-torque'],
  width: 118,
  height: 96,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'NEMA 23 1.26Nm 2.8A Bipolar Stepper', partNumber: '23HS22-2804S', valueLabel: '1.8° • 2.8A Bipolar', category: 'Actuators', approxCostUsd: 24.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.a_plus && pinNetMap.a_minus) {
      out.push({ kind: 'inductor', id: `n23_a_${instance.instanceId}`, nodeA: pinNetMap.a_plus, nodeB: pinNetMap.a_minus, inductance: 0.003, dcResistance: 1.5, pinAId: 'a_plus', pinBId: 'a_minus' });
    }
    if (pinNetMap.b_plus && pinNetMap.b_minus) {
      out.push({ kind: 'inductor', id: `n23_b_${instance.instanceId}`, nodeA: pinNetMap.b_plus, nodeB: pinNetMap.b_minus, inductance: 0.003, dcResistance: 1.5, pinAId: 'b_plus', pinBId: 'b_minus' });
    }
    return out;
  },
  checkerRules: [],
  getLiveReading: (runtime) => {
    const ia = Math.abs(runtime.pinCurrents.a_plus ?? 0);
    return { label: ia > 0.05 ? `Energized (${ia.toFixed(2)}A)` : 'Idle Holding' };
  },
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={118} height={96} title="NEMA 23" subtitle="2.8A Stepper" pcbColor="#334155" chipLabel="SHAFT" chipShape="can" isRunning={isRunning} />
  ),
};
