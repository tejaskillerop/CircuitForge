import { PartDefinition } from '../types';
import { buildSingleRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

export interface Bmp280Props extends Record<string, unknown> {
  pressureHpa: number;
  temperatureC: number;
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

export const bmp280Part: PartDefinition<Bmp280Props> = {
  id: 'bmp280',
  name: 'BMP280 Pressure Sensor',
  category: 'input',
  description: '3.3V I2C/SPI barometric pressure (300–1100 hPa) & temperature sensor.',
  pinoutNote: 'GY-BMP280 6-pin module: VCC (3.3V), GND, SCL, SDA, CSB, SDO. Simplified model.',
  tags: ['bmp280', 'barometer', 'pressure', 'altitude', 'i2c', 'sensor'],
  width: 132,
  height: 88,
  defaultProps: { pressureHpa: 1013, temperatureC: 23 },
  propertySchema: [
    { key: 'pressureHpa', label: 'Pressure (hPa)', type: 'number', unit: 'hPa', min: 300, max: 1100, step: 1 },
    { key: 'temperatureC', label: 'Temperature (°C)', type: 'number', unit: '°C', min: -40, max: 85, step: 1 },
  ],
  pins: PINS,
  bomSpec: () => ({
    partName: 'BMP280 Barometric Pressure & Temp Breakout',
    partNumber: 'GY-BMP280-3.3',
    valueLabel: '300–1100 hPa / 3.3V',
    category: 'Sensors',
    approxCostUsd: 1.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `bmp_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 12000, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: (_r, props) => ({ label: `${props.pressureHpa ?? 1013} hPa • ${props.temperatureC ?? 23}°C`, status: 'normal' }),
  renderSvg: ({ instance, isRunning }) => (
    <GrittyBoardBody width={132} height={88} title="BMP280" subtitle={`${String(instance.props.pressureHpa ?? 1013)} hPa`} accent="#38bdf8" bodyFill="#2e1b3b" hasUsb={false} isRunning={isRunning} />
  ),
};
