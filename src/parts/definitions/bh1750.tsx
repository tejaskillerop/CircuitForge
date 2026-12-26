import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V–5V LDO)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (I2C 0x23)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C 0x23)', shortLabel: 'SDA', type: 'digital' },
    { id: 'addr', name: 'ADDR (0x23/0x5C)', shortLabel: 'ADR', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 82, startOffset: 18, pitch: 20 }
);

export const bh1750Part: PartDefinition<{ lux: number }> = {
  id: 'bh1750',
  name: 'BH1750 Lux Sensor (GY-302)',
  category: 'input',
  subcategory: 'Optical & Audio Sensors',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.mouser.com/datasheet/2/348/bh1750fvi-e-186247.pdf',
  description: 'Popular GY-302 ROHM digital I2C lux sensor (`1–65535 lx`, default `0x23`).',
  pinoutNote: 'Datasheet Ref: ROHM BH1750FVI (VCC, GND, SCL, SDA, ADDR). Lux slider included.',
  tags: ['bh1750', 'gy-302', 'lux', 'light', 'i2c'],
  width: 116,
  height: 82,
  defaultProps: { lux: 320 },
  propertySchema: [{ key: 'lux', label: 'Illuminance (lx)', type: 'number', min: 1, max: 65535 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'GY-302 BH1750FVI Digital Lux Sensor', partNumber: 'GY-302', valueLabel: '1–65535 lx • 0x23', category: 'Sensors', approxCostUsd: 1.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, ratio: Math.min(1, Number(instance.props.lux ?? 320) / 10000), loadOhms: 1400 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'BH1750 GY-302', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.8, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vcc ?? 0) > 2.6 ? `${props.lux} lx` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={116} height={82} title="BH1750" subtitle={`${instance.props.lux} lx`} pcbColor="#1d4ed8" chipShape="lens" isRunning={isRunning} />,
};
