import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyDipIcBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: '1A', name: 'Pin 1: 1A Input', shortLabel: '1A', type: 'digital' },
  { id: '1Y', name: 'Pin 2: 1Y = !1A', shortLabel: '1Y', type: 'output' },
  { id: '2A', name: 'Pin 3: 2A Input', shortLabel: '2A', type: 'digital' },
  { id: '2Y', name: 'Pin 4: 2Y = !2A', shortLabel: '2Y', type: 'output' },
  { id: '3A', name: 'Pin 5: 3A Input', shortLabel: '3A', type: 'digital' },
  { id: '3Y', name: 'Pin 6: 3Y = !3A', shortLabel: '3Y', type: 'output' },
  { id: 'GND', name: 'Pin 7: GND', shortLabel: 'GND', type: 'ground', optional: false },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'VCC', name: 'Pin 14: VCC (2V–6V)', shortLabel: 'VCC', type: 'power', maxV: 6, optional: false },
  { id: '6A', name: 'Pin 13: 6A Input', shortLabel: '6A', type: 'digital' },
  { id: '6Y', name: 'Pin 12: 6Y = !6A', shortLabel: '6Y', type: 'output' },
  { id: '5A', name: 'Pin 11: 5A Input', shortLabel: '5A', type: 'digital' },
  { id: '5Y', name: 'Pin 10: 5Y = !5A', shortLabel: '5Y', type: 'output' },
  { id: '4A', name: 'Pin 9: 4A Input', shortLabel: '4A', type: 'digital' },
  { id: '4Y', name: 'Pin 8: 4Y = !4A', shortLabel: '4Y', type: 'output' },
];

const WIDTH = 112;
const HEIGHT = 148;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 22, 18, 6, 25);

export const ic74hc04Part: PartDefinition = {
  id: 'ic-74hc04',
  name: '74HC04 Hex Inverter (NOT)',
  category: 'ic',
  description: '6-channel CMOS logic NOT inverter in DIP-14 (2V–6V).',
  pinoutNote: '74HC04 DIP-14 datasheet: 6× NOT inverters, Pin 7=GND, Pin 14=VCC. Channel 1 simulated.',
  tags: ['74hc04', 'not', 'inverter', 'logic', 'cmos', 'dip-14'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'SN74HC04N Hex Inverter (DIP-14)',
    partNumber: 'SN74HC04N',
    valueLabel: '6× NOT / 2–6V',
    category: 'ICs & Logic',
    approxCostUsd: 0.35,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vcc = (runtime.pinVoltages.VCC ?? 5) - (runtime.pinVoltages.GND ?? 0);
    const highIn = (runtime.pinVoltages['1A'] ?? 0) > vcc * 0.5;
    return [
      { kind: 'voltage_source', id: `7404_${instance.instanceId}`, posNode: pinNetMap['1Y'], negNode: pinNetMap.GND, voltage: highIn ? 0 : Math.max(0, vcc), seriesResistance: 35, posPinId: '1Y' },
    ];
  },
  getLiveReading: (runtime) => ({ label: `1Y ${(runtime.pinVoltages['1Y'] ?? 0).toFixed(1)}V`, status: 'normal' }),
  renderSvg: () => <GrittyDipIcBody width={WIDTH} height={HEIGHT} title="74HC04" subtitle="HEX INV" accent="#fb923c" />,
};
