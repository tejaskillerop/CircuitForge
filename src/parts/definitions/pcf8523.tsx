import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN Supply (3.3V–5V)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL I2C Clock (0x68)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA I2C Data (0x68)', shortLabel: 'SDA', type: 'digital' },
    { id: 'sqw', name: 'SQW Open-Drain Square Wave', shortLabel: 'SQW', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 90, startOffset: 20, pitch: 20 }
);

export const pcf8523Part: PartDefinition = {
  id: 'pcf8523',
  name: 'PCF8523 Real-Time Clock Breakout',
  category: 'ic',
  subcategory: 'RTC & Memory',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.nxp.com/docs/en/data-sheet/PCF8523.pdf',
  description: 'NXP ultra-low-power I2C CMOS Real-Time Clock breakout with CR1220 coin cell backup.',
  pinoutNote: 'Datasheet Ref: Adafruit PCF8523 Breakout (VIN, GND, SCL, SDA, SQW).',
  tags: ['pcf8523', 'rtc', 'nxp', 'i2c', 'clock', 'low-power'],
  width: 120,
  height: 90,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'PCF8523 Low-Power RTC Module', partNumber: 'ADA-3295', valueLabel: '3.3V–5V I2C', category: 'ICs & Logic', approxCostUsd: 5.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `pcf8523_q_${instance.instanceId}`, nodeA: pinNetMap.vin, nodeB: pinNetMap.gnd, resistance: 5200, pinAId: 'vin', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'PCF8523', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 2.0, maxV: 5.5 })],
  getLiveReading: (runtime) => ({ label: (runtime.pinVoltages.vin ?? 0) >= 2 ? 'RTC Active (0x68)' : 'Backup Coin Cell' }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={120} height={90} title="PCF8523" subtitle="Low-Power RTC" pcbColor="#18181b" chipLabel="CR1220" chipShape="can" isRunning={isRunning} />
  ),
};
