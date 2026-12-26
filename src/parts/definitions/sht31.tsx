import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN (2.15V–5.5V)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (I2C Clock)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C Data)', shortLabel: 'SDA', type: 'digital' },
    { id: 'adr', name: 'ADR (0x44/0x45)', shortLabel: 'ADR', type: 'digital' },
    { id: 'al', name: 'AL Alert Out', shortLabel: 'AL', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 84, startOffset: 16, pitch: 18 }
);

export const sht31Part: PartDefinition<{ tempC: number; humidityPct: number }> = {
  id: 'sht31',
  name: 'SHT31-D Precision Temp/RH',
  category: 'input',
  subcategory: 'Temp & Weather',
  modelQuality: 'simplified',
  datasheetUrl: 'https://sensirion.com/media/documents/213E6A3B/63A5A569/Datasheet_SHT3x_DIS.pdf',
  description: 'Sensirion ±0.2°C / ±2%RH precision I2C weather sensor breakout (`0x44`).',
  pinoutNote: 'Datasheet Ref: Sensirion SHT31-DIS (6 pins: VIN, GND, SCL, SDA, ADR, AL). Simplified alert threshold.',
  tags: ['sht31', 'sensirion', 'temperature', 'humidity', 'precision', 'i2c'],
  width: 122,
  height: 84,
  defaultProps: { tempC: 25, humidityPct: 50 },
  propertySchema: [
    { key: 'tempC', label: 'Temperature (°C)', type: 'number', min: -40, max: 125 },
    { key: 'humidityPct', label: 'Relative Humidity (%)', type: 'number', min: 0, max: 100 },
  ],
  pins: PINS,
  bomSpec: () => ({ partName: 'Sensirion SHT31-D Temp & Humidity Breakout', partNumber: 'ADA-2857', valueLabel: '2.2–5.5V • ±0.2°C', category: 'Sensors', approxCostUsd: 13.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vin', ratio: Number(instance.props.humidityPct ?? 50) / 100, analogPin: 'al', loadOhms: 850 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'SHT31-D', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 2.15, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vin ?? 0) > 2.1 ? `${props.tempC}°C · ${props.humidityPct}%RH` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={122} height={84} title="SHT31-D" subtitle={`${instance.props.tempC}°C • ${instance.props.humidityPct}%`} pcbColor="#0f172a" chipLabel="SHT31" isRunning={isRunning} />,
};
