import { PartDefinition } from '../types';
import { buildSingleRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

export interface Bme280Props extends Record<string, unknown> {
  pressureHpa: number;
  temperatureC: number;
  humidityPct: number;
}

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (1.8V–3.6V)', shortLabel: 'VCC', type: 'power', maxV: 3.6, optional: false },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (I2C/SPI)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C/SDI)', shortLabel: 'SDA', type: 'digital' },
    { id: 'csb', name: 'CSB (SPI CS)', shortLabel: 'CSB', type: 'digital' },
    { id: 'sdo', name: 'SDO (ADDR/MISO)', shortLabel: 'SDO', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 16, pitch: 20 }
);

export const bme280Part: PartDefinition<Bme280Props> = {
  id: 'bme280',
  name: 'BME280 Env Sensor (T/H/P)',
  category: 'input',
  description: '3.3V Bosch BME280 temperature, humidity & barometric pressure I2C/SPI sensor.',
  pinoutNote: 'GY-BME280 6-pin module: VCC (3.3V), GND, SCL, SDA, CSB, SDO. Simplified model.',
  tags: ['bme280', 'weather', 'pressure', 'humidity', 'temperature', 'i2c', 'sensor'],
  width: 132,
  height: 88,
  defaultProps: { pressureHpa: 1013, temperatureC: 24, humidityPct: 48 },
  propertySchema: [
    { key: 'temperatureC', label: 'Temperature (°C)', type: 'number', unit: '°C', min: -40, max: 85, step: 1 },
    { key: 'humidityPct', label: 'Humidity (%)', type: 'number', unit: '%', min: 0, max: 100, step: 1 },
    { key: 'pressureHpa', label: 'Pressure (hPa)', type: 'number', unit: 'hPa', min: 300, max: 1100, step: 1 },
  ],
  pins: PINS,
  bomSpec: () => ({
    partName: 'BME280 Temperature/Humidity/Pressure Breakout',
    partNumber: 'GY-BME280-3.3',
    valueLabel: 'T/H/P I2C 3.3V',
    category: 'Sensors',
    approxCostUsd: 3.2,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `bme_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 12000, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: (_r, props) => ({ label: `${props.temperatureC ?? 24}°C ${props.humidityPct ?? 48}% ${props.pressureHpa ?? 1013}hPa`, status: 'normal' }),
  renderSvg: ({ instance, isRunning }) => (
    <GrittyBoardBody width={132} height={88} title="BME280" subtitle={`${String(instance.props.temperatureC ?? 24)}°C ${String(instance.props.humidityPct ?? 48)}%`} accent="#2dd4bf" bodyFill="#1e1b4b" hasUsb={false} isRunning={isRunning} />
  ),
};
