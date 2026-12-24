import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyDipIcBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: 'SH_LD', name: 'Pin 1: SH/LD (Shift/Load!)', shortLabel: 'PL', type: 'digital' },
  { id: 'CLK', name: 'Pin 2: CLK Clock', shortLabel: 'CLK', type: 'digital' },
  { id: 'E', name: 'Pin 3: Parallel E', shortLabel: 'D4', type: 'digital' },
  { id: 'F', name: 'Pin 4: Parallel F', shortLabel: 'D5', type: 'digital' },
  { id: 'G', name: 'Pin 5: Parallel G', shortLabel: 'D6', type: 'digital' },
  { id: 'H', name: 'Pin 6: Parallel H', shortLabel: 'D7', type: 'digital' },
  { id: 'QH_N', name: 'Pin 7: QH! Inverted', shortLabel: 'QH!', type: 'output' },
  { id: 'GND', name: 'Pin 8: GND', shortLabel: 'GND', type: 'ground', optional: false },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'VCC', name: 'Pin 16: VCC (2V–6V)', shortLabel: 'VCC', type: 'power', maxV: 6, optional: false },
  { id: 'CLK_INH', name: 'Pin 15: CLK INH', shortLabel: 'CE', type: 'digital' },
  { id: 'D', name: 'Pin 14: Parallel D', shortLabel: 'D3', type: 'digital' },
  { id: 'C', name: 'Pin 13: Parallel C', shortLabel: 'D2', type: 'digital' },
  { id: 'B', name: 'Pin 12: Parallel B', shortLabel: 'D1', type: 'digital' },
  { id: 'A', name: 'Pin 11: Parallel A', shortLabel: 'D0', type: 'digital' },
  { id: 'SER', name: 'Pin 10: SER Serial In', shortLabel: 'DS', type: 'digital' },
  { id: 'QH', name: 'Pin 9: QH Serial Out', shortLabel: 'Q7', type: 'output' },
];

const WIDTH = 116;
const HEIGHT = 166;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 22, 18, 6, 25);

export const ic74hc165Part: PartDefinition = {
  id: 'ic-74hc165',
  name: '74HC165 Input Shift Reg',
  category: 'ic',
  description: '8-bit Parallel-In / Serial-Out (PISO) shift register in DIP-16 for reading 8 inputs over 3 pins.',
  pinoutNote: 'SN74HC165N DIP-16 datasheet: A–H parallel inputs, SH/LD, CLK, CLK_INH, QH serial output. Simplified model.',
  tags: ['74hc165', 'shift register', 'piso', 'input expander', 'dip-16'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'SN74HC165N 8-Bit PISO Shift Register (DIP-16)',
    partNumber: 'SN74HC165N',
    valueLabel: '8-In → Serial',
    category: 'ICs & Logic',
    approxCostUsd: 0.55,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `165_${instance.instanceId}`, nodeA: pinNetMap.VCC, nodeB: pinNetMap.GND, resistance: 45000, pinAId: 'VCC', pinBId: 'GND' },
  ],
  getLiveReading: () => ({ label: '8-Bit PISO (Sim)', status: 'normal' }),
  renderSvg: () => <GrittyDipIcBody width={WIDTH} height={HEIGHT} title="74HC165" subtitle="PISO 8-IN" accent="#38bdf8" />,
};
