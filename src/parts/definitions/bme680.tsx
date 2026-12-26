import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN (3.3V–5V)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'sck', name: 'SCK / SCL', shortLabel: 'SCL', type: 'digital' },
    { id: 'sdi', name: 'SDI / SDA', shortLabel: 'SDA', type: 'digital' },
    { id: 'sdo', name: 'SDO / ADR', shortLabel: 'SDO', type: 'digital' },
    { id: 'cs', name: 'CS (SPI/I2C)', shortLabel: 'CS', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 16, pitch: 18 }
);

export const bme680Part: PartDefinition<{ iaqIndex: number; tempC: number }> = {
  id: 'bme680',
  name: 'BME680 4-in-1 Env/Gas',
  category: 'input',
  subcategory: 'Gas & Water',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.bosch-sensortec.com/media/boschsensortec/downloads/datasheets/bst-bme680-ds001.pdf',
  description: 'Bosch 4-in-1 gas VOC, barometric pressure, humidity & temperature sensor (`I2C/SPI`).',
  pinoutNote: 'Datasheet Ref: Bosch BME680 (VIN, GND, SCK, SDI, SDO, CS). Includes IAQ & temp sliders.',
  tags: ['bme680', 'bosch', 'voc', 'gas', 'humidity', 'pressure', 'temp'],
  width: 122,
  height: 88,
  defaultProps: { iaqIndex: 65, tempC: 24 },
  propertySchema: [
    { key: 'iaqIndex', label: 'IAQ Index (0–500)', type: 'number', min: 0, max: 500 },
    { key: 'tempC', label: 'Temp (°C)', type: 'number', min: -20, max: 85 },
  ],
  pins: PINS,
  bomSpec: () => ({ partName: 'Bosch BME680 4-in-1 Environmental Module', partNumber: 'ADA-3660', valueLabel: '4-in-1 • I2C/SPI', category: 'Sensors', approxCostUsd: 18.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vin', ratio: Number(instance.props.iaqIndex ?? 65) / 500, loadOhms: 280 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'BME680', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 2.5, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vin ?? 0) > 2.4 ? `IAQ ${props.iaqIndex} • ${props.tempC}°C` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={122} height={88} title="BME680" subtitle={`IAQ ${instance.props.iaqIndex} ${instance.props.tempC}°C`} pcbColor="#581c87" chipShape="can" isRunning={isRunning} />,
};
