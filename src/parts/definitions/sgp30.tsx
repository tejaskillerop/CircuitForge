import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN (3.3V–5V LDO)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (I2C 0x58)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C 0x58)', shortLabel: 'SDA', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 82, startOffset: 22, pitch: 20 }
);

export const sgp30Part: PartDefinition<{ tvocPpb: number }> = {
  id: 'sgp30',
  name: 'SGP30 TVOC & eCO2 Sensor',
  category: 'input',
  subcategory: 'Gas & Water',
  modelQuality: 'simplified',
  datasheetUrl: 'https://sensirion.com/media/documents/984E0DD5/61644B8B/Sensirion_Gas_Sensors_SGP30_Datasheet.pdf',
  description: 'Sensirion multi-pixel MOX air quality module with fixed I2C `0x58` & onboard 1.8V LDO.',
  pinoutNote: 'Datasheet Ref: Sensirion SGP30 (VIN, GND, SCL, SDA, 0x58). Simplified TVOC slider.',
  tags: ['sgp30', 'sensirion', 'tvoc', 'eco2', 'air quality', 'i2c'],
  width: 108,
  height: 82,
  defaultProps: { tvocPpb: 120 },
  propertySchema: [{ key: 'tvocPpb', label: 'TVOC (ppb)', type: 'number', min: 0, max: 10000 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Sensirion SGP30 Air Quality Breakout', partNumber: 'ADA-3709', valueLabel: '3.3–5V • I2C 0x58', category: 'Sensors', approxCostUsd: 17.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vin', ratio: Math.min(1, Number(instance.props.tvocPpb ?? 120) / 5000), loadOhms: 105 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'SGP30', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 2.8, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vin ?? 0) > 2.6 ? `TVOC ${props.tvocPpb} ppb` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={108} height={82} title="SGP30" subtitle={`${instance.props.tvocPpb} ppb`} pcbColor="#18181b" chipShape="mesh" isRunning={isRunning} />,
};
