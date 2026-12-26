import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN (2.2V–5.5V)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (I2C Clock 0x38)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C Data 0x38)', shortLabel: 'SDA', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 82, startOffset: 24, pitch: 20 }
);

export const aht20Part: PartDefinition<{ tempC: number; humidityPct: number }> = {
  id: 'aht20',
  name: 'AHT20 Temp & Humidity',
  category: 'input',
  subcategory: 'Temp & Weather',
  modelQuality: 'simplified',
  datasheetUrl: 'https://cdn-learn.adafruit.com/assets/assets/000/091/676/original/AHT20-datasheet-2020-4-16.pdf',
  description: 'Modern ASAIR AHT20 factory-calibrated I2C temperature & RH sensor (fixed address 0x38).',
  pinoutNote: 'Datasheet Ref: ASAIR AHT20 4-pin breakout (VIN, GND, SCL, SDA, 0x38). Environment sliders included.',
  tags: ['aht20', 'temperature', 'humidity', 'i2c', 'sensor'],
  width: 108,
  height: 82,
  defaultProps: { tempC: 24, humidityPct: 48 },
  propertySchema: [
    { key: 'tempC', label: 'Temperature (°C)', type: 'number', min: -20, max: 80 },
    { key: 'humidityPct', label: 'Humidity (%)', type: 'number', min: 0, max: 100 },
  ],
  pins: PINS,
  bomSpec: () => ({ partName: 'ASAIR AHT20 I2C Temp & Humidity Module', partNumber: 'ADA-4566', valueLabel: '2.2–5.5V • 0x38', category: 'Sensors', approxCostUsd: 4.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vin', ratio: Number(instance.props.humidityPct ?? 48) / 100, loadOhms: 950 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'AHT20 Sensor', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 2.2, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vin ?? 0) >= 2.2 ? `${props.tempC}°C · ${props.humidityPct}%` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={108} height={82} title="AHT20" subtitle={`${instance.props.tempC}°C ${instance.props.humidityPct}%`} pcbColor="#18181b" chipLabel="AHT20" isRunning={isRunning} />,
};
