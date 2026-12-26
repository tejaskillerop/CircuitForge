import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN (3.3V–5V Breakout)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'sda', name: 'SDA (I2C Data)', shortLabel: 'SDA', type: 'digital' },
    { id: 'scl', name: 'SCL (I2C Clock)', shortLabel: 'SCL', type: 'digital' },
    { id: 'addr', name: 'ADDR (0x29/0x39/0x49)', shortLabel: 'ADR', type: 'digital' },
    { id: 'int', name: 'INT Interrupt', shortLabel: 'INT', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 84, startOffset: 16, pitch: 18 }
);

export const tsl2561Part: PartDefinition<{ lux: number }> = {
  id: 'tsl2561',
  name: 'TSL2561 Luminosity Sensor',
  category: 'input',
  subcategory: 'Optical & Audio Sensors',
  modelQuality: 'simplified',
  datasheetUrl: 'https://cdn-shop.adafruit.com/datasheets/TSL2561.pdf',
  description: 'Dual broadband + IR photodiode I2C lux sensor matching human-eye photopic response.',
  pinoutNote: 'Datasheet Ref: TAOS TSL2561 (VIN, GND, SDA, SCL, ADDR, INT). Luminosity slider included.',
  tags: ['tsl2561', 'luminosity', 'lux', 'ir', 'light', 'i2c'],
  width: 122,
  height: 84,
  defaultProps: { lux: 600 },
  propertySchema: [{ key: 'lux', label: 'Broadband Lux', type: 'number', min: 0, max: 40000 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'TSL2561 Digital Luminosity Breakout', partNumber: 'ADA-439', valueLabel: '0.1–40k lx • I2C', category: 'Sensors', approxCostUsd: 5.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vin', ratio: Math.min(1, Number(instance.props.lux ?? 600) / 10000), loadOhms: 1400 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'TSL2561', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 2.7, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vin ?? 0) > 2.5 ? `${props.lux} lx` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={122} height={84} title="TSL2561" subtitle={`${instance.props.lux} lx`} pcbColor="#1e40af" chipShape="lens" isRunning={isRunning} />,
};
