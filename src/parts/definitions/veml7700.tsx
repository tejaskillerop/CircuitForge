import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN (3.3V–5V LDO)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: '3vo', name: '3VO Out', shortLabel: '3V3', type: 'power', maxV: 3.6 },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'sda', name: 'SDA (I2C 0x10)', shortLabel: 'SDA', type: 'digital' },
    { id: 'scl', name: 'SCL (I2C 0x10)', shortLabel: 'SCL', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 82, startOffset: 18, pitch: 20 }
);

export const veml7700Part: PartDefinition<{ lux: number }> = {
  id: 'veml7700',
  name: 'VEML7700 120klx Lux Sensor',
  category: 'input',
  subcategory: 'Optical & Audio Sensors',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.vishay.com/docs/84286/veml7700.pdf',
  description: 'Vishay 16-bit high-dynamic-range ambient light sensor (`0–120,000 lux`, I2C `0x10`).',
  pinoutNote: 'Datasheet Ref: Vishay VEML7700 (VIN, 3VO, GND, SDA, SCL). Lux environment slider.',
  tags: ['veml7700', 'lux', 'ambient light', 'vishay', 'i2c'],
  width: 116,
  height: 82,
  defaultProps: { lux: 450 },
  propertySchema: [{ key: 'lux', label: 'Ambient Light (lux)', type: 'number', min: 0, max: 100000 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Vishay VEML7700 I2C Lux Sensor', partNumber: 'ADA-4162', valueLabel: '0–120 klx • 0x10', category: 'Sensors', approxCostUsd: 4.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vin', ratio: Math.min(1, Number(instance.props.lux ?? 450) / 10000), loadOhms: 1500 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'VEML7700', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 2.5, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vin ?? 0) > 2.4 ? `${props.lux} lx` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={116} height={82} title="VEML7700" subtitle={`${instance.props.lux} lx`} pcbColor="#18181b" chipShape="lens" isRunning={isRunning} />,
};
