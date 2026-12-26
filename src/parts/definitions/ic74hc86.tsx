import { PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, checkSupplyBounds, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'a1', name: 'Pin 1: 1A', shortLabel: '1A', type: 'digital' },
    { id: 'b1', name: 'Pin 2: 1B', shortLabel: '1B', type: 'digital' },
    { id: 'y1', name: 'Pin 3: 1Y = 1A ^ 1B', shortLabel: '1Y', type: 'output' },
    { id: 'a2', name: 'Pin 4: 2A', shortLabel: '2A', type: 'digital' },
    { id: 'b2', name: 'Pin 5: 2B', shortLabel: '2B', type: 'digital' },
    { id: 'y2', name: 'Pin 6: 2Y = 2A ^ 2B', shortLabel: '2Y', type: 'output' },
    { id: 'gnd', name: 'Pin 7: GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'y3', name: 'Pin 8: 3Y', shortLabel: '3Y', type: 'output' },
    { id: 'a3', name: 'Pin 9: 3A', shortLabel: '3A', type: 'digital' },
    { id: 'b3', name: 'Pin 10: 3B', shortLabel: '3B', type: 'digital' },
    { id: 'y4', name: 'Pin 11: 4Y', shortLabel: '4Y', type: 'output' },
    { id: 'a4', name: 'Pin 12: 4A', shortLabel: '4A', type: 'digital' },
    { id: 'b4', name: 'Pin 13: 4B', shortLabel: '4B', type: 'digital' },
    { id: 'vcc', name: 'Pin 14: VCC (2.0V–6.0V)', shortLabel: 'VCC', type: 'power', maxV: 6, optional: false },
  ] as SimplePinSpec[],
  86,
  18,
  16
);

export const ic74hc86Part: PartDefinition = {
  id: 'ic-74hc86',
  name: '74HC86 Quad 2-Input XOR Gate (DIP-14)',
  category: 'ic',
  subcategory: 'CMOS & Logic ICs',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/sn74hc86.pdf',
  description: 'High-speed CMOS quad 2-input Exclusive-OR logic gate for adders & phase comparators (DIP-14).',
  pinoutNote: 'Datasheet Ref: TI SN74HC86N DIP-14 pins 1..14.',
  tags: ['74hc86', 'xor-gate', 'logic', 'cmos', 'adder', 'ti', 'dip14'],
  width: 86,
  height: 132,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'SN74HC86N Quad 2-Input XOR Gate', partNumber: 'SN74HC86N', valueLabel: '2–6V CMOS DIP-14', category: 'ICs & Logic', approxCostUsd: 0.45 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `hc86_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 12000, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: '74HC86', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2, maxV: 6 })],
  getLiveReading: (runtime) => ({ label: `VCC ${(runtime.pinVoltages.vcc ?? 0).toFixed(1)}V • 4× XOR` }),
  renderSvg: () => <GrittyDipIcBody width={86} height={132} title="74HC86" subtitle="QUAD XOR" />,
};
