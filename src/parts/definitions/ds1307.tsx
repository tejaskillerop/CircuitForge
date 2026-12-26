import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'sq', name: 'SQ Square-Wave Output', shortLabel: 'SQ', type: 'output' },
    { id: 'ds', name: 'DS DS18B20 1-Wire Pad', shortLabel: 'DS', type: 'digital' },
    { id: 'scl', name: 'SCL I2C Clock (0x68)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA I2C Data (0x68)', shortLabel: 'SDA', type: 'digital' },
    { id: 'vcc', name: 'VCC Supply (5V DC)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 18, pitch: 18 }
);

export const ds1307Part: PartDefinition = {
  id: 'ds1307',
  name: 'DS1307 I2C Real-Time Clock Module',
  category: 'ic',
  subcategory: 'RTC & Memory',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.analog.com/media/en/technical-documentation/data-sheets/DS1307.pdf',
  description: 'Tiny RTC 5V I2C Real-Time Clock with CR2032 battery backup (simplified bus model).',
  pinoutNote: 'Datasheet Ref: Tiny RTC 6-pin header (SQ, DS, SCL, SDA, VCC, GND).',
  tags: ['ds1307', 'rtc', 'clock', 'i2c', 'time', 'cr2032'],
  width: 128,
  height: 92,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'DS1307 I2C Tiny RTC Module', partNumber: 'MOD-DS1307', valueLabel: '5V I2C 0x68', category: 'ICs & Logic', approxCostUsd: 1.8 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `ds1307_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 2800, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'DS1307', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.5, maxV: 5.5 })],
  getLiveReading: (runtime) => ({ label: (runtime.pinVoltages.vcc ?? 0) >= 4.5 ? 'RTC Running (0x68)' : 'Backup Cell Mode' }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={128} height={92} title="DS1307" subtitle="Tiny RTC" pcbColor="#1e3a8a" chipLabel="CR2032" chipShape="can" isRunning={isRunning} />
  ),
};
