import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyDipIcBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: 'Y4', name: 'Pin 1: CH4 I/O', shortLabel: 'Y4', type: 'analog' },
  { id: 'Y6', name: 'Pin 2: CH6 I/O', shortLabel: 'Y6', type: 'analog' },
  { id: 'COM', name: 'Pin 3: Z Common I/O', shortLabel: 'Z', type: 'analog' },
  { id: 'Y7', name: 'Pin 4: CH7 I/O', shortLabel: 'Y7', type: 'analog' },
  { id: 'Y5', name: 'Pin 5: CH5 I/O', shortLabel: 'Y5', type: 'analog' },
  { id: 'INH', name: 'Pin 6: INH Inhibit (Active HIGH)', shortLabel: 'INH', type: 'digital' },
  { id: 'VEE', name: 'Pin 7: VEE (Negative Ref)', shortLabel: 'VEE', type: 'ground' },
  { id: 'VSS', name: 'Pin 8: VSS / GND', shortLabel: 'GND', type: 'ground', optional: false },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'VDD', name: 'Pin 16: VDD (+3V to +18V)', shortLabel: 'VDD', type: 'power', maxV: 18, optional: false },
  { id: 'Y2', name: 'Pin 15: CH2 I/O', shortLabel: 'Y2', type: 'analog' },
  { id: 'Y1', name: 'Pin 14: CH1 I/O', shortLabel: 'Y1', type: 'analog' },
  { id: 'Y0', name: 'Pin 13: CH0 I/O', shortLabel: 'Y0', type: 'analog' },
  { id: 'Y3', name: 'Pin 12: CH3 I/O', shortLabel: 'Y3', type: 'analog' },
  { id: 'A', name: 'Pin 11: Select A (LSB)', shortLabel: 'A', type: 'digital' },
  { id: 'B', name: 'Pin 10: Select B', shortLabel: 'B', type: 'digital' },
  { id: 'C', name: 'Pin 9: Select C (MSB)', shortLabel: 'C', type: 'digital' },
];

const WIDTH = 116;
const HEIGHT = 166;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 22, 18, 18, 25);

export const cd4051Part: PartDefinition = {
  id: 'cd4051',
  name: 'CD4051 8-Ch Analog Mux',
  category: 'ic',
  description: '8-channel analog/digital bidirectional multiplexer/demultiplexer in DIP-16.',
  pinoutNote: 'TI CD4051BE DIP-16 datasheet: Common Z routed to Y0–Y7 by binary A, B, C select lines. Simplified model.',
  tags: ['cd4051', 'mux', 'multiplexer', 'analog', 'dip-16'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'CD4051BE 8-Channel Analog Mux/Demux (DIP-16)',
    partNumber: 'CD4051BE',
    valueLabel: '8:1 Analog Mux (~120Ω)',
    category: 'ICs & Logic',
    approxCostUsd: 0.45,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `4051_ch0_${instance.instanceId}`, nodeA: pinNetMap.COM, nodeB: pinNetMap.Y0, resistance: 120, pinAId: 'COM', pinBId: 'Y0' },
  ],
  getLiveReading: () => ({ label: '8:1 Mux (Sim)', status: 'normal' }),
  renderSvg: () => <GrittyDipIcBody width={WIDTH} height={HEIGHT} title="CD4051" subtitle="8-CH MUX" accent="#38bdf8" />,
};
