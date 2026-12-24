import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyDipIcBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: '1CLR', name: 'Pin 1: 1CLR (Active LOW)', shortLabel: '1CLR', type: 'digital' },
  { id: '1D', name: 'Pin 2: 1D Data', shortLabel: '1D', type: 'digital' },
  { id: '1CLK', name: 'Pin 3: 1CLK Rising Edge', shortLabel: '1CLK', type: 'digital' },
  { id: '1PRE', name: 'Pin 4: 1PRE (Active LOW)', shortLabel: '1PRE', type: 'digital' },
  { id: '1Q', name: 'Pin 5: 1Q Output', shortLabel: '1Q', type: 'output' },
  { id: '1QN', name: 'Pin 6: 1Q! Inverted', shortLabel: '1Q!', type: 'output' },
  { id: 'GND', name: 'Pin 7: GND', shortLabel: 'GND', type: 'ground', optional: false },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'VCC', name: 'Pin 14: VCC (2V–6V)', shortLabel: 'VCC', type: 'power', maxV: 6, optional: false },
  { id: '2CLR', name: 'Pin 13: 2CLR (Active LOW)', shortLabel: '2CLR', type: 'digital' },
  { id: '2D', name: 'Pin 12: 2D Data', shortLabel: '2D', type: 'digital' },
  { id: '2CLK', name: 'Pin 11: 2CLK Rising Edge', shortLabel: '2CLK', type: 'digital' },
  { id: '2PRE', name: 'Pin 10: 2PRE (Active LOW)', shortLabel: '2PRE', type: 'digital' },
  { id: '2Q', name: 'Pin 9: 2Q Output', shortLabel: '2Q', type: 'output' },
  { id: '2QN', name: 'Pin 8: 2Q! Inverted', shortLabel: '2Q!', type: 'output' },
];

const WIDTH = 116;
const HEIGHT = 148;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 22, 18, 6, 25);

export const ic74hc74Part: PartDefinition = {
  id: 'ic-74hc74',
  name: '74HC74 Dual D Flip-Flop',
  category: 'ic',
  description: 'Dual positive-edge-triggered D flip-flop with Preset & Clear in DIP-14.',
  pinoutNote: '74HC74 DIP-14 datasheet: 2× D flip-flops with active-low PRE & CLR. Simplified static model.',
  tags: ['74hc74', 'flip-flop', 'latch', 'd-type', 'dip-14'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'SN74HC74N Dual D Flip-Flop (DIP-14)',
    partNumber: 'SN74HC74N',
    valueLabel: 'Dual D-FF / 2–6V',
    category: 'ICs & Logic',
    approxCostUsd: 0.45,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `7474_${instance.instanceId}`, nodeA: pinNetMap.VCC, nodeB: pinNetMap.GND, resistance: 50000, pinAId: 'VCC', pinBId: 'GND' },
  ],
  getLiveReading: () => ({ label: 'Dual D-FF (Sim Model)', status: 'normal' }),
  renderSvg: () => <GrittyDipIcBody width={WIDTH} height={HEIGHT} title="74HC74" subtitle="DUAL D-FF" accent="#38bdf8" />,
};
