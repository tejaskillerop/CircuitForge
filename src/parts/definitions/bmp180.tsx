import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN (3.3V–5V LDO)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (I2C 0x77)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C 0x77)', shortLabel: 'SDA', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 80, startOffset: 22, pitch: 20 }
);

export const bmp180Part: PartDefinition<{ pressureHpa: number }> = {
  id: 'bmp180',
  name: 'BMP180 Barometer (GY-68)',
  category: 'input',
  subcategory: 'Temp & Weather',
  modelQuality: 'simplified',
  datasheetUrl: 'https://cdn-shop.adafruit.com/datasheets/BST-BMP180-DS000-09.pdf',
  description: 'Bosch BMP180 GY-68 I2C barometric pressure & altitude sensor (`0x77`).',
  pinoutNote: 'Datasheet Ref: Bosch BMP180 (VIN, GND, SCL, SDA). Includes atmospheric pressure hPa slider.',
  tags: ['bmp180', 'gy-68', 'pressure', 'barometer', 'altitude', 'i2c'],
  width: 104,
  height: 80,
  defaultProps: { pressureHpa: 1013 },
  propertySchema: [{ key: 'pressureHpa', label: 'Pressure (hPa)', type: 'number', min: 300, max: 1100 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'GY-68 BMP180 I2C Pressure Sensor', partNumber: 'GY-68', valueLabel: '300–1100 hPa • 0x77', category: 'Sensors', approxCostUsd: 1.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vin', ratio: (Number(instance.props.pressureHpa ?? 1013) - 300) / 800, loadOhms: 820 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'BMP180', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 2.5, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vin ?? 0) > 2.4 ? `${props.pressureHpa} hPa` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={104} height={80} title="BMP180" subtitle={`${instance.props.pressureHpa} hPa`} pcbColor="#1d4ed8" chipShape="can" isRunning={isRunning} />,
};
