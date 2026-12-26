import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN (3.3V–5V LDO)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'sda', name: 'SDA (I2C Data 0x69)', shortLabel: 'SDA', type: 'digital' },
    { id: 'scl', name: 'SCL (I2C Clock 0x69)', shortLabel: 'SCL', type: 'digital' },
    { id: 'int', name: 'INT Threshold Out', shortLabel: 'INT', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 22, pitch: 20 }
);

export const amg8833Part: PartDefinition<{ hotSpotC: number }> = {
  id: 'amg8833',
  name: 'AMG8833 8×8 Thermal Camera',
  category: 'input',
  subcategory: 'Optical & Audio Sensors',
  modelQuality: 'simplified',
  datasheetUrl: 'https://cdn-learn.adafruit.com/assets/assets/000/043/261/original/Grid-EYE_SPECIFICATIONS%28Reference%29.pdf',
  description: 'Panasonic Grid-EYE 8×8 (64-pixel) infrared thermal imaging array over I2C (`0x69`).',
  pinoutNote: 'Datasheet Ref: Panasonic AMG8833 (VIN, GND, SDA, SCL, INT). Hotspot temp slider included.',
  tags: ['amg8833', 'thermal', 'camera', 'ir', 'grid-eye', '8x8'],
  width: 124,
  height: 92,
  defaultProps: { hotSpotC: 36 },
  propertySchema: [{ key: 'hotSpotC', label: 'Peak Pixel Temp (°C)', type: 'number', min: 0, max: 80 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Panasonic AMG8833 Grid-EYE 8×8 IR Thermal Breakout', partNumber: 'ADA-3538', valueLabel: 'I2C 0x69 • 8×8 Pixels', category: 'Sensors', approxCostUsd: 39.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vin', ratio: Number(instance.props.hotSpotC ?? 36) / 80, analogPin: 'int', loadOhms: 520 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'AMG8833 Thermal Array', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 3.0, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vin ?? 0) > 2.8 ? `8×8 Peak ${props.hotSpotC}°C` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={124} height={92} title="AMG8833" subtitle={`MAX ${instance.props.hotSpotC}°C`} pcbColor="#18181b" chipShape="lens" isRunning={isRunning} />,
};
