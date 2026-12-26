import { PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, checkSupplyBounds, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'out1', name: 'Pin 1: OUT1 Open-Collector', shortLabel: 'O1', type: 'output' },
    { id: 'out2', name: 'Pin 2: OUT2 Open-Collector', shortLabel: 'O2', type: 'output' },
    { id: 'vcc', name: 'Pin 3: VCC+ Supply (2V–36V)', shortLabel: 'VCC', type: 'power', maxV: 36, optional: false },
    { id: 'in2_neg', name: 'Pin 4: 2IN- Inverting', shortLabel: '2-', type: 'analog' },
    { id: 'in2_pos', name: 'Pin 5: 2IN+ Non-Inverting', shortLabel: '2+', type: 'analog' },
    { id: 'in1_neg', name: 'Pin 6: 1IN- Inverting', shortLabel: '1-', type: 'analog' },
    { id: 'in1_pos', name: 'Pin 7: 1IN+ Non-Inverting', shortLabel: '1+', type: 'analog' },
  ] as SimplePinSpec[],
  [
    { id: 'gnd', name: 'Pin 8: GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'in4_neg', name: 'Pin 9: 4IN- Inverting', shortLabel: '4-', type: 'analog' },
    { id: 'in4_pos', name: 'Pin 10: 4IN+ Non-Inverting', shortLabel: '4+', type: 'analog' },
    { id: 'in3_neg', name: 'Pin 11: 3IN- Inverting', shortLabel: '3-', type: 'analog' },
    { id: 'in3_pos', name: 'Pin 12: 3IN+ Non-Inverting', shortLabel: '3+', type: 'analog' },
    { id: 'out3', name: 'Pin 13: OUT3 Open-Collector', shortLabel: 'O3', type: 'output' },
    { id: 'out4', name: 'Pin 14: OUT4 Open-Collector', shortLabel: 'O4', type: 'output' },
  ] as SimplePinSpec[],
  86,
  18,
  16
);

export const icLm339Part: PartDefinition = {
  id: 'ic-lm339',
  name: 'LM339 Quad Differential Comparator (DIP-14)',
  category: 'ic',
  subcategory: 'Timers & Op-Amps',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/lm339.pdf',
  description: 'TI LM339N quad open-collector comparator (2V–36V, VCC at pin 3, GND at pin 8).',
  pinoutNote: 'Datasheet Ref: TI LM339N DIP-14 counter-clockwise pins 1..14.',
  tags: ['lm339', 'comparator', 'quad', 'analog', 'open-collector', 'ti'],
  width: 86,
  height: 132,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'TI LM339N Quad Comparator IC', partNumber: 'LM339N', valueLabel: '2–36V Quad DIP-14', category: 'ICs & Logic', approxCostUsd: 0.45 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `lm339_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 4500, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'LM339', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2, maxV: 36 })],
  getLiveReading: (runtime) => ({ label: `VCC ${(runtime.pinVoltages.vcc ?? 0).toFixed(1)}V • 4× Comp` }),
  renderSvg: () => <GrittyDipIcBody width={86} height={132} title="LM339N" subtitle="4× COMP" />,
};
