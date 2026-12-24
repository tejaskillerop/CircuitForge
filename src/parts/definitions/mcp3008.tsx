import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyDipIcBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = Array.from({ length: 8 }, (_, i) => ({
  id: `CH${i}`,
  name: `Pin ${i + 1}: CH${i} Analog In`,
  shortLabel: `CH${i}`,
  type: 'analog',
}));

const RIGHT: SimplePinSpec[] = [
  { id: 'VDD', name: 'Pin 16: VDD (2.7V–5.5V)', shortLabel: 'VDD', type: 'power', maxV: 5.5, optional: false },
  { id: 'VREF', name: 'Pin 15: VREF', shortLabel: 'VREF', type: 'analog' },
  { id: 'AGND', name: 'Pin 14: AGND', shortLabel: 'AGND', type: 'ground' },
  { id: 'CLK', name: 'Pin 13: CLK (SPI SCK)', shortLabel: 'CLK', type: 'digital' },
  { id: 'DOUT', name: 'Pin 12: DOUT (SPI MISO)', shortLabel: 'DOUT', type: 'output' },
  { id: 'DIN', name: 'Pin 11: DIN (SPI MOSI)', shortLabel: 'DIN', type: 'digital' },
  { id: 'CS', name: 'Pin 10: CS/SHDN!', shortLabel: 'CS', type: 'digital' },
  { id: 'DGND', name: 'Pin 9: DGND', shortLabel: 'DGND', type: 'ground', optional: false },
];

const WIDTH = 120;
const HEIGHT = 166;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 22, 18, 5.5, 20);

export const mcp3008Part: PartDefinition = {
  id: 'mcp3008',
  name: 'MCP3008 8-Ch 10-Bit ADC',
  category: 'ic',
  description: '8-channel 10-bit SPI ADC in DIP-16 (ideal for adding analog inputs to Raspberry Pi).',
  pinoutNote: 'Microchip MCP3008 DIP-16: Pins 1–8 = CH0–CH7; Pins 9–16 = DGND, CS, DIN, DOUT, CLK, AGND, VREF, VDD. Simplified model.',
  tags: ['mcp3008', 'adc', 'spi', '10-bit', 'raspberry pi', 'dip-16'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'MCP3008-I/P 8-Ch 10-Bit SPI ADC (DIP-16)',
    partNumber: 'MCP3008-I/P',
    valueLabel: '8-Ch 10-bit SPI',
    category: 'ICs & Logic',
    approxCostUsd: 2.9,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `3008_${instance.instanceId}`, nodeA: pinNetMap.VDD, nodeB: pinNetMap.DGND, resistance: 20000, pinAId: 'VDD', pinBId: 'DGND' },
  ],
  getLiveReading: (runtime) => ({ label: `CH0 ${(runtime.pinVoltages.CH0 ?? 0).toFixed(2)}V (SPI)`, status: 'normal' }),
  renderSvg: () => <GrittyDipIcBody width={WIDTH} height={HEIGHT} title="MCP3008" subtitle="8CH 10b ADC" accent="#4ade80" />,
};
