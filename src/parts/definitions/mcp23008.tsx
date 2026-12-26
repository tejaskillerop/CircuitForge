import { PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, checkSupplyBounds, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'scl', name: 'SCL I2C Clock (Pin 1)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA I2C Data (Pin 2)', shortLabel: 'SDA', type: 'digital' },
    { id: 'a2', name: 'A2 Address Bit 2 (Pin 3)', shortLabel: 'A2', type: 'digital' },
    { id: 'a1', name: 'A1 Address Bit 1 (Pin 4)', shortLabel: 'A1', type: 'digital' },
    { id: 'a0', name: 'A0 Address Bit 0 (Pin 5)', shortLabel: 'A0', type: 'digital' },
    { id: 'rst', name: 'RESET Active Low (Pin 6)', shortLabel: 'RST', type: 'digital' },
    { id: 'nc', name: 'NC Not Connected (Pin 7)', shortLabel: 'NC', type: 'passive', optional: true },
    { id: 'int', name: 'INT Interrupt Output (Pin 8)', shortLabel: 'INT', type: 'output' },
    { id: 'vss', name: 'VSS Ground 0V (Pin 9)', shortLabel: 'VSS', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'gp0', name: 'GP0 GPIO 0 (Pin 10)', shortLabel: 'GP0', type: 'digital' },
    { id: 'gp1', name: 'GP1 GPIO 1 (Pin 11)', shortLabel: 'GP1', type: 'digital' },
    { id: 'gp2', name: 'GP2 GPIO 2 (Pin 12)', shortLabel: 'GP2', type: 'digital' },
    { id: 'gp3', name: 'GP3 GPIO 3 (Pin 13)', shortLabel: 'GP3', type: 'digital' },
    { id: 'gp4', name: 'GP4 GPIO 4 (Pin 14)', shortLabel: 'GP4', type: 'digital' },
    { id: 'gp5', name: 'GP5 GPIO 5 (Pin 15)', shortLabel: 'GP5', type: 'digital' },
    { id: 'gp6', name: 'GP6 GPIO 6 (Pin 16)', shortLabel: 'GP6', type: 'digital' },
    { id: 'gp7', name: 'GP7 GPIO 7 (Pin 17)', shortLabel: 'GP7', type: 'digital' },
    { id: 'vdd', name: 'VDD Supply 1.8V–5.5V (Pin 18)', shortLabel: 'VDD', type: 'power', maxV: 5.5, optional: false },
  ] as SimplePinSpec[],
  86,
  18,
  16
);

export const mcp23008Part: PartDefinition = {
  id: 'mcp23008',
  name: 'MCP23008 8-Bit I2C I/O Expander',
  category: 'ic',
  subcategory: 'Drivers & Expanders',
  modelQuality: 'simplified',
  datasheetUrl: 'https://ww1.microchip.com/downloads/en/DeviceDoc/21919e.pdf',
  description: 'Microchip 8-bit bi-directional I2C GPIO port expander with interrupt output (DIP-18, simplified).',
  pinoutNote: 'Datasheet Ref: Microchip MCP23008 PDIP-18 pins 1..18.',
  tags: ['mcp23008', 'expander', 'gpio', 'i2c', 'microchip', '8-bit'],
  width: 86,
  height: 164,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'MCP23008-E/P 8-Bit I2C Expander', partNumber: 'MCP23008-E/P', valueLabel: '1.8–5.5V • DIP-18', category: 'ICs & Logic', approxCostUsd: 1.45 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `mcp23008_q_${instance.instanceId}`, nodeA: pinNetMap.vdd, nodeB: pinNetMap.vss, resistance: 4200, pinAId: 'vdd', pinBId: 'vss' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MCP23008', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vdd', gndPin: 'vss', minV: 1.8, maxV: 5.5 })],
  getLiveReading: (runtime) => ({ label: `VDD ${(runtime.pinVoltages.vdd ?? 0).toFixed(1)}V • 8 GPIO` }),
  renderSvg: () => <GrittyDipIcBody width={86} height={164} title="MCP23008" subtitle="I2C 8-GPIO" />,
};
