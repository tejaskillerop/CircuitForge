import { PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, checkSupplyBounds, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'a0', name: 'A0 Address Bit 0 (Pin 1)', shortLabel: 'A0', type: 'digital' },
    { id: 'a1', name: 'A1 Address Bit 1 (Pin 2)', shortLabel: 'A1', type: 'digital' },
    { id: 'a2', name: 'A2 Address Bit 2 (Pin 3)', shortLabel: 'A2', type: 'digital' },
    { id: 'gnd', name: 'GND Ground (Pin 4)', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'sda', name: 'SDA I2C Serial Data (Pin 5)', shortLabel: 'SDA', type: 'digital' },
    { id: 'scl', name: 'SCL I2C Serial Clock (Pin 6)', shortLabel: 'SCL', type: 'digital' },
    { id: 'wp', name: 'WP Write Protect (Pin 7)', shortLabel: 'WP', type: 'digital' },
    { id: 'vcc', name: 'VCC Supply 1.8V–5.5V (Pin 8)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
  ] as SimplePinSpec[],
  84,
  18,
  16
);

export const at24c32Part: PartDefinition = {
  id: 'at24c32',
  name: 'AT24C32 32Kbit I2C EEPROM',
  category: 'ic',
  subcategory: 'RTC & Memory',
  modelQuality: 'simplified',
  datasheetUrl: 'https://ww1.microchip.com/downloads/en/DeviceDoc/doc0336.pdf',
  description: '4KB (32Kbit) I2C two-wire serial EEPROM non-volatile memory IC (DIP-8, simplified).',
  pinoutNote: 'Datasheet Ref: Microchip AT24C32 PDIP-8 pins 1..8 (A0, A1, A2, GND, SDA, SCL, WP, VCC).',
  tags: ['at24c32', 'eeprom', 'i2c', 'memory', '4kb', 'dip8'],
  width: 84,
  height: 84,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'AT24C32 32Kbit I2C EEPROM IC', partNumber: 'AT24C32-PU', valueLabel: '4KB I2C DIP-8', category: 'ICs & Logic', approxCostUsd: 0.85 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `at24c32_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 5000, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'AT24C32', instanceId: instance.instanceId, pinNetMap, runtime, minV: 1.8, maxV: 5.5 })],
  getLiveReading: (runtime) => ({ label: (runtime.pinVoltages.wp ?? 0) > 2 ? 'Write Protected' : '4KB R/W Ready' }),
  renderSvg: () => <GrittyDipIcBody width={84} height={84} title="AT24C32" subtitle="32K I2C" />,
};
