import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyDipIcBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: '1A', name: 'Pin 1: 1A Input', shortLabel: '1A', type: 'digital' },
  { id: '1B', name: 'Pin 2: 1B Input', shortLabel: '1B', type: 'digital' },
  { id: '1Y', name: 'Pin 3: 1Y = !(1A·1B)', shortLabel: '1Y', type: 'output' },
  { id: '2A', name: 'Pin 4: 2A Input', shortLabel: '2A', type: 'digital' },
  { id: '2B', name: 'Pin 5: 2B Input', shortLabel: '2B', type: 'digital' },
  { id: '2Y', name: 'Pin 6: 2Y = !(2A·2B)', shortLabel: '2Y', type: 'output' },
  { id: 'GND', name: 'Pin 7: GND', shortLabel: 'GND', type: 'ground', optional: false },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'VCC', name: 'Pin 14: VCC (2V–6V)', shortLabel: 'VCC', type: 'power', maxV: 6, optional: false },
  { id: '4B', name: 'Pin 13: 4B Input', shortLabel: '4B', type: 'digital' },
  { id: '4A', name: 'Pin 12: 4A Input', shortLabel: '4A', type: 'digital' },
  { id: '4Y', name: 'Pin 11: 4Y = !(4A·4B)', shortLabel: '4Y', type: 'output' },
  { id: '3B', name: 'Pin 10: 3B Input', shortLabel: '3B', type: 'digital' },
  { id: '3A', name: 'Pin 9: 3A Input', shortLabel: '3A', type: 'digital' },
  { id: '3Y', name: 'Pin 8: 3Y = !(3A·3B)', shortLabel: '3Y', type: 'output' },
];

const WIDTH = 112;
const HEIGHT = 148;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 22, 18, 6, 25);

export const ic74hc00Part: PartDefinition = {
  id: 'ic-74hc00',
  name: '74HC00 Quad NAND Gate',
  category: 'ic',
  description: 'Quad 2-input positive NAND gate in DIP-14 (2V–6V CMOS logic).',
  pinoutNote: '74HC00 DIP-14 datasheet: 4× 2-input NAND gates, Pin 7=GND, Pin 14=VCC. Gate 1 simulated interactively.',
  tags: ['74hc00', 'nand', 'logic', 'gate', 'cmos', 'dip-14'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'SN74HC00N Quad 2-Input NAND (DIP-14)',
    partNumber: 'SN74HC00N',
    valueLabel: '2V–6V CMOS DIP-14',
    category: 'ICs & Logic',
    approxCostUsd: 0.35,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vcc = (runtime.pinVoltages.VCC ?? 5) - (runtime.pinVoltages.GND ?? 0);
    const a = (runtime.pinVoltages['1A'] ?? 0) > vcc * 0.5;
    const b = (runtime.pinVoltages['1B'] ?? 0) > vcc * 0.5;
    const y = !(a && b) ? Math.max(0, vcc) : 0;
    return [
      { kind: 'voltage_source', id: `7400_${instance.instanceId}`, posNode: pinNetMap['1Y'], negNode: pinNetMap.GND, voltage: y, seriesResistance: 35, posPinId: '1Y' },
    ];
  },
  getLiveReading: (runtime) => ({ label: `1Y ${(runtime.pinVoltages['1Y'] ?? 0).toFixed(1)}V`, status: 'normal' }),
  renderSvg: () => <GrittyDipIcBody width={WIDTH} height={HEIGHT} title="74HC00" subtitle="QUAD NAND" accent="#fb923c" />,
};
