import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN (3.3V–5V LDO)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'sck', name: 'SCK / SCL', shortLabel: 'SCK', type: 'digital' },
    { id: 'sdi', name: 'SDI / SDA', shortLabel: 'SDI', type: 'digital' },
    { id: 'sdo', name: 'SDO / ADR', shortLabel: 'SDO', type: 'digital' },
    { id: 'cs', name: 'CS (SPI/I2C)', shortLabel: 'CS', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 84, startOffset: 16, pitch: 18 }
);

export const bmp388Part: PartDefinition<{ pressureHpa: number }> = {
  id: 'bmp388',
  name: 'BMP388 24-Bit Barometer',
  category: 'input',
  subcategory: 'Temp & Weather',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.bosch-sensortec.com/media/boschsensortec/downloads/datasheets/bst-bmp388-ds001.pdf',
  description: '24-bit drone-grade low-noise Bosch barometric pressure sensor (±0.08 hPa relative).',
  pinoutNote: 'Datasheet Ref: Bosch BMP388 (VIN, GND, SCK, SDI, SDO, CS). Includes pressure slider.',
  tags: ['bmp388', 'bosch', 'barometer', 'altimeter', '24-bit', 'drone'],
  width: 122,
  height: 84,
  defaultProps: { pressureHpa: 1010 },
  propertySchema: [{ key: 'pressureHpa', label: 'Pressure (hPa)', type: 'number', min: 300, max: 1250 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Bosch BMP388 24-Bit Barometer Breakout', partNumber: 'ADA-3966', valueLabel: '24-bit • I2C/SPI', category: 'Sensors', approxCostUsd: 9.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vin', ratio: (Number(instance.props.pressureHpa ?? 1010) - 300) / 950, loadOhms: 780 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'BMP388', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 2.5, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vin ?? 0) > 2.4 ? `${props.pressureHpa} hPa` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={122} height={84} title="BMP388" subtitle={`${instance.props.pressureHpa} hPa`} pcbColor="#0f172a" chipShape="can" isRunning={isRunning} />,
};
