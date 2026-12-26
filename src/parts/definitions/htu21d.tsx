import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VCC (3.3V max on bare IC / LDO)', shortLabel: 'VIN', type: 'power', maxV: 3.6, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (I2C Clock 0x40)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C Data 0x40)', shortLabel: 'SDA', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 80, startOffset: 22, pitch: 20 }
);

export const htu21dPart: PartDefinition<{ humidityPct: number; tempC: number }> = {
  id: 'htu21d',
  name: 'HTU21D Humidity/Temp (GY-21)',
  category: 'input',
  subcategory: 'Temp & Weather',
  modelQuality: 'simplified',
  datasheetUrl: 'https://cdn-shop.adafruit.com/datasheets/1899_HTU21D.pdf',
  description: 'Compact GY-21 / HTU21D digital I2C humidity sensor (`0x40`, 3.3V IC).',
  pinoutNote: 'Datasheet Ref: TE HTU21D 4-pin module (`VIN, GND, SCL, SDA`). Checker warns if bare 3.3V IC exceeds 3.6V.',
  tags: ['htu21d', 'gy-21', 'humidity', 'temperature', 'i2c'],
  width: 104,
  height: 80,
  defaultProps: { humidityPct: 55, tempC: 23 },
  propertySchema: [
    { key: 'humidityPct', label: 'Humidity (%)', type: 'number', min: 0, max: 100 },
    { key: 'tempC', label: 'Temperature (°C)', type: 'number', min: -30, max: 85 },
  ],
  pins: PINS,
  bomSpec: () => ({ partName: 'HTU21D / GY-21 I2C Humidity Module', partNumber: 'HTU21D-GY21', valueLabel: '3.3V • I2C 0x40', category: 'Sensors', approxCostUsd: 3.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vin', ratio: Number(instance.props.humidityPct ?? 55) / 100, loadOhms: 900 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'HTU21D GY-21', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 1.8, maxV: 3.6 })],
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={104} height={80} title="HTU21D" subtitle={`${instance.props.humidityPct}%RH 3V3`} pcbColor="#581c87" chipLabel="GY-21" isRunning={isRunning} />,
};
