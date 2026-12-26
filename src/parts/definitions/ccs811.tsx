import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V)', shortLabel: '3V3', type: 'power', maxV: 3.6, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (I2C Clock 0x5A)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C Data 0x5A)', shortLabel: 'SDA', type: 'digital' },
    { id: 'wake', name: 'WAKE (Tie LOW to enable)', shortLabel: 'WAK', type: 'digital' },
    { id: 'int', name: 'INT Threshold Out', shortLabel: 'INT', type: 'output' },
    { id: 'rst', name: 'RST Reset (Active Low)', shortLabel: 'RST', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 16, pitch: 17 }
);

export const ccs811Part: PartDefinition<{ eco2Ppm: number }> = {
  id: 'ccs811',
  name: 'CCS811 Air Quality (eCO2/TVOC)',
  category: 'input',
  subcategory: 'Gas & Water',
  modelQuality: 'simplified',
  datasheetUrl: 'https://cdn.sparkfun.com/assets/2/c/c/6/5/CCS811_Datasheet-DS000459.pdf',
  description: 'Digital MOX indoor air quality breakout reporting equivalent CO2 (`400–8192 ppm`) & TVOC.',
  pinoutNote: 'Datasheet Ref: ams CCS811 CJMCU-811 (VCC 3.3V, GND, SCL, SDA, WAKE, INT, RST). Tie WAKE to GND!',
  tags: ['ccs811', 'eco2', 'tvoc', 'air quality', 'gas', 'i2c'],
  width: 134,
  height: 88,
  defaultProps: { eco2Ppm: 620 },
  propertySchema: [{ key: 'eco2Ppm', label: 'Equivalent CO2 (ppm)', type: 'number', min: 400, max: 8000 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'CCS811 Digital eCO2/TVOC Breakout', partNumber: 'CJMCU-811', valueLabel: '3.3V • I2C 0x5A', category: 'Sensors', approxCostUsd: 8.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, ratio: Number(instance.props.eco2Ppm ?? 620) / 8000, loadOhms: 140 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'CCS811', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.0, maxV: 3.6 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vcc ?? 0) > 2.0 ? `${props.eco2Ppm} ppm` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={134} height={88} title="CCS811" subtitle={`${instance.props.eco2Ppm} ppm`} pcbColor="#581c87" chipShape="mesh" isRunning={isRunning} />,
};
