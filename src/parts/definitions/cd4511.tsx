import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyDipIcBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: 'B', name: 'Pin 1: BCD Input B', shortLabel: 'B', type: 'digital' },
  { id: 'C', name: 'Pin 2: BCD Input C', shortLabel: 'C', type: 'digital' },
  { id: 'LT', name: 'Pin 3: Lamp Test (Active LOW)', shortLabel: 'LT', type: 'digital' },
  { id: 'BI', name: 'Pin 4: Blanking (Active LOW)', shortLabel: 'BI', type: 'digital' },
  { id: 'LE', name: 'Pin 5: Latch Enable', shortLabel: 'LE', type: 'digital' },
  { id: 'D', name: 'Pin 6: BCD Input D', shortLabel: 'D', type: 'digital' },
  { id: 'A', name: 'Pin 7: BCD Input A', shortLabel: 'A', type: 'digital' },
  { id: 'GND', name: 'Pin 8: VSS / GND', shortLabel: 'GND', type: 'ground', optional: false },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'VDD', name: 'Pin 16: VDD (3V–18V)', shortLabel: 'VDD', type: 'power', maxV: 18, optional: false },
  { id: 'f', name: 'Pin 15: Segment f', shortLabel: 'f', type: 'output' },
  { id: 'g', name: 'Pin 14: Segment g', shortLabel: 'g', type: 'output' },
  { id: 'a', name: 'Pin 13: Segment a', shortLabel: 'a', type: 'output' },
  { id: 'b', name: 'Pin 12: Segment b', shortLabel: 'b', type: 'output' },
  { id: 'c', name: 'Pin 11: Segment c', shortLabel: 'c', type: 'output' },
  { id: 'd', name: 'Pin 10: Segment d', shortLabel: 'd', type: 'output' },
  { id: 'e', name: 'Pin 9: Segment e', shortLabel: 'e', type: 'output' },
];

const WIDTH = 116;
const HEIGHT = 166;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 22, 18, 18, 25);

export const cd4511Part: PartDefinition = {
  id: 'cd4511',
  name: 'CD4511 BCD-to-7-Seg',
  category: 'ic',
  description: 'BCD to 7-segment latch/decoder/driver in DIP-16 (common-cathode driver, 3V–18V).',
  pinoutNote: 'TI CD4511BE DIP-16 datasheet: Inputs A, B, C, D, LT, BI, LE; Outputs a–g (25mA max/seg). Simplified model.',
  tags: ['cd4511', 'bcd', '7-segment', 'decoder', 'cmos', 'dip-16'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'CD4511BE BCD-to-7-Segment Decoder (DIP-16)',
    partNumber: 'CD4511BE',
    valueLabel: '3–18V / 25mA Driver',
    category: 'ICs & Logic',
    approxCostUsd: 0.6,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `4511_${instance.instanceId}`, nodeA: pinNetMap.VDD, nodeB: pinNetMap.GND, resistance: 45000, pinAId: 'VDD', pinBId: 'GND' },
  ],
  getLiveReading: () => ({ label: 'BCD→7Seg (Sim)', status: 'normal' }),
  renderSvg: () => <GrittyDipIcBody width={WIDTH} height={HEIGHT} title="CD4511" subtitle="BCD-7SEG" accent="#fb923c" />,
};
