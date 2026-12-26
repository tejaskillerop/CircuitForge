import { PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, checkSupplyBounds, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'ch0', name: 'CH0 Analog Ch 0 (Pin 1)', shortLabel: 'CH0', type: 'analog' },
    { id: 'ch1', name: 'CH1 Analog Ch 1 (Pin 2)', shortLabel: 'CH1', type: 'analog' },
    { id: 'ch2', name: 'CH2 Analog Ch 2 (Pin 3)', shortLabel: 'CH2', type: 'analog' },
    { id: 'ch3', name: 'CH3 Analog Ch 3 (Pin 4)', shortLabel: 'CH3', type: 'analog' },
    { id: 'ch4', name: 'CH4 Analog Ch 4 (Pin 5)', shortLabel: 'CH4', type: 'analog' },
    { id: 'ch5', name: 'CH5 Analog Ch 5 (Pin 6)', shortLabel: 'CH5', type: 'analog' },
    { id: 'ch6', name: 'CH6 Analog Ch 6 (Pin 7)', shortLabel: 'CH6', type: 'analog' },
    { id: 'ch7', name: 'CH7 Analog Ch 7 (Pin 8)', shortLabel: 'CH7', type: 'analog' },
  ] as SimplePinSpec[],
  [
    { id: 'dgnd', name: 'DGND Digital Ground (Pin 9)', shortLabel: 'DGD', type: 'ground', optional: false },
    { id: 'cs', name: 'CS/SHDN SPI Chip Select (Pin 10)', shortLabel: 'CS', type: 'digital' },
    { id: 'din', name: 'DIN SPI MOSI Input (Pin 11)', shortLabel: 'DIN', type: 'digital' },
    { id: 'dout', name: 'DOUT SPI MISO Output (Pin 12)', shortLabel: 'DO', type: 'output' },
    { id: 'clk', name: 'CLK SPI Clock (Pin 13)', shortLabel: 'CLK', type: 'digital' },
    { id: 'agnd', name: 'AGND Analog Ground (Pin 14)', shortLabel: 'AGD', type: 'ground' },
    { id: 'vref', name: 'VREF Reference Voltage (Pin 15)', shortLabel: 'REF', type: 'power' },
    { id: 'vdd', name: 'VDD Supply 2.7V–5.5V (Pin 16)', shortLabel: 'VDD', type: 'power', maxV: 5.5, optional: false },
  ] as SimplePinSpec[],
  88,
  18,
  16
);

export const mcp3208Part: PartDefinition = {
  id: 'mcp3208',
  name: 'MCP3208 8-Ch 12-Bit SPI ADC',
  category: 'ic',
  subcategory: 'ADC & DAC',
  modelQuality: 'simplified',
  datasheetUrl: 'https://ww1.microchip.com/downloads/en/DeviceDoc/21298e.pdf',
  description: 'Microchip 8-channel 12-bit 100kSPS SAR SPI ADC IC (DIP-16, simplified SPI telemetry).',
  pinoutNote: 'Datasheet Ref: Microchip MCP3208 DIP-16 pins 1..16.',
  tags: ['mcp3208', 'adc', '12-bit', 'spi', '8-ch', 'microchip'],
  width: 88,
  height: 148,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'MCP3208-CI/P 12-Bit 8-Ch SPI ADC', partNumber: 'MCP3208-CI/P', valueLabel: '2.7–5.5V • DIP-16', category: 'ICs & Logic', approxCostUsd: 3.4 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `mcp3208_q_${instance.instanceId}`, nodeA: pinNetMap.vdd, nodeB: pinNetMap.dgnd, resistance: 4500, pinAId: 'vdd', pinBId: 'dgnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MCP3208', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vdd', gndPin: 'dgnd', minV: 2.7, maxV: 5.5 })],
  getLiveReading: (runtime) => ({ label: `CH0 ${(runtime.pinVoltages.ch0 ?? 0).toFixed(2)}V • CH1 ${(runtime.pinVoltages.ch1 ?? 0).toFixed(2)}V` }),
  renderSvg: () => <GrittyDipIcBody width={88} height={148} title="MCP3208" subtitle="12B SPI ADC" />,
};
