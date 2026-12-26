import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN (3.3V–5V GY-906)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (SMBus Clock 0x5A)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (SMBus Data 0x5A)', shortLabel: 'SDA', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 22, pitch: 22 }
);

export const mlx90614Part: PartDefinition<{ objectTempC: number }> = {
  id: 'mlx90614',
  name: 'MLX90614 IR Thermometer',
  category: 'input',
  subcategory: 'Temp & Weather',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.melexis.com/-/media/files/documents/datasheets/mlx90614-datasheet-melexis.pdf',
  description: 'Non-contact Melexis TO-39 infrared thermopile module (`-70°C to +380°C`, I2C `0x5A`).',
  pinoutNote: 'Datasheet Ref: Melexis MLX90614 GY-906 (VIN, GND, SCL, SDA). Object temperature environment slider.',
  tags: ['mlx90614', 'gy-906', 'infrared', 'thermometer', 'non-contact', 'i2c'],
  width: 112,
  height: 88,
  defaultProps: { objectTempC: 37 },
  propertySchema: [{ key: 'objectTempC', label: 'Target Object Temp (°C)', type: 'number', min: -20, max: 300 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'MLX90614 GY-906 Non-Contact IR Thermometer', partNumber: 'GY-906', valueLabel: 'I2C 0x5A • -70..380°C', category: 'Sensors', approxCostUsd: 8.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vin', ratio: (Number(instance.props.objectTempC ?? 37) + 20) / 320, loadOhms: 650 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MLX90614 GY-906', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 3.0, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vin ?? 0) > 2.8 ? `Obj ${props.objectTempC}°C` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={112} height={88} title="MLX90614" subtitle={`OBJ ${instance.props.objectTempC}°C`} pcbColor="#581c87" chipShape="can" isRunning={isRunning} />,
};
