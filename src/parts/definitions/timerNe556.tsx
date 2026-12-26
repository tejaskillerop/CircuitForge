import { PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, checkSupplyBounds, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'disch1', name: 'Pin 1: 1DISCH Discharge 1', shortLabel: 'DC1', type: 'passive' },
    { id: 'thres1', name: 'Pin 2: 1THRES Threshold 1', shortLabel: 'TH1', type: 'analog' },
    { id: 'ctrl1', name: 'Pin 3: 1CONT Control 1', shortLabel: 'CV1', type: 'analog' },
    { id: 'rst1', name: 'Pin 4: 1RESET Reset 1', shortLabel: 'RS1', type: 'digital' },
    { id: 'out1', name: 'Pin 5: 1OUT Output 1', shortLabel: 'OT1', type: 'output' },
    { id: 'trig1', name: 'Pin 6: 1TRIG Trigger 1', shortLabel: 'TR1', type: 'analog' },
    { id: 'gnd', name: 'Pin 7: GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'trig2', name: 'Pin 8: 2TRIG Trigger 2', shortLabel: 'TR2', type: 'analog' },
    { id: 'out2', name: 'Pin 9: 2OUT Output 2', shortLabel: 'OT2', type: 'output' },
    { id: 'rst2', name: 'Pin 10: 2RESET Reset 2', shortLabel: 'RS2', type: 'digital' },
    { id: 'ctrl2', name: 'Pin 11: 2CONT Control 2', shortLabel: 'CV2', type: 'analog' },
    { id: 'thres2', name: 'Pin 12: 2THRES Threshold 2', shortLabel: 'TH2', type: 'analog' },
    { id: 'disch2', name: 'Pin 13: 2DISCH Discharge 2', shortLabel: 'DC2', type: 'passive' },
    { id: 'vcc', name: 'Pin 14: VCC Supply (4.5V–16V)', shortLabel: 'VCC', type: 'power', maxV: 16, optional: false },
  ] as SimplePinSpec[],
  86,
  18,
  16
);

export const timerNe556Part: PartDefinition = {
  id: 'timer-ne556',
  name: 'NE556 Dual Precision Timer IC (DIP-14)',
  category: 'ic',
  subcategory: 'Timers & Op-Amps',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/ne556.pdf',
  description: 'Two independent 555 oscillators/one-shots in a single DIP-14 package (4.5V–16V). Simplified DC output.',
  pinoutNote: 'Datasheet Ref: TI NE556N DIP-14 counter-clockwise pins 1..14.',
  tags: ['ne556', '556', 'timer', 'dual-555', 'oscillator', 'pwm', 'dip14'],
  width: 86,
  height: 132,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'NE556N Dual Precision Timer IC', partNumber: 'NE556N', valueLabel: '4.5–16V Dual 555 DIP-14', category: 'ICs & Logic', approxCostUsd: 0.75 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `ne556_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1200, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'NE556', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.5, maxV: 16 })],
  getLiveReading: (runtime) => ({ label: `VCC ${(runtime.pinVoltages.vcc ?? 0).toFixed(1)}V • Dual Timer` }),
  renderSvg: () => <GrittyDipIcBody width={86} height={132} title="NE556N" subtitle="DUAL 555" />,
};
