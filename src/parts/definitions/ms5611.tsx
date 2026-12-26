import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V–5V LDO)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL / SCLK', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA / SDI', shortLabel: 'SDA', type: 'digital' },
    { id: 'sdo', name: 'SDO / ADR', shortLabel: 'SDO', type: 'digital' },
    { id: 'csb', name: 'CSB (LOW=SPI, HIGH=I2C)', shortLabel: 'CSB', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 84, startOffset: 16, pitch: 18 }
);

export const ms5611Part: PartDefinition<{ pressureHpa: number }> = {
  id: 'ms5611',
  name: 'MS5611 Variometer (GY-63)',
  category: 'input',
  subcategory: 'Temp & Weather',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.te.com/commerce/DocumentDelivery/DDEController?Action=srchrtrv&DocNm=MS5611-01BA03',
  description: 'High-resolution TE MS5611 10cm variometer / barometer module (`0x77` I2C or SPI).',
  pinoutNote: 'Datasheet Ref: TE MS5611 GY-63 (VCC, GND, SCL, SDA, SDO, CSB). Includes hPa pressure slider.',
  tags: ['ms5611', 'gy-63', 'variometer', 'altimeter', 'barometer'],
  width: 122,
  height: 84,
  defaultProps: { pressureHpa: 998 },
  propertySchema: [{ key: 'pressureHpa', label: 'Pressure (hPa)', type: 'number', min: 200, max: 1200 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'GY-63 MS5611 High-Res Altimeter', partNumber: 'GY-63', valueLabel: '10cm Res • I2C/SPI', category: 'Sensors', approxCostUsd: 6.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, ratio: (Number(instance.props.pressureHpa ?? 998) - 200) / 1000, loadOhms: 680 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MS5611 GY-63', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.8, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vcc ?? 0) > 2.6 ? `${props.pressureHpa} hPa` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={122} height={84} title="MS5611" subtitle={`${instance.props.pressureHpa} hPa`} pcbColor="#1d4ed8" chipShape="can" isRunning={isRunning} />,
};
