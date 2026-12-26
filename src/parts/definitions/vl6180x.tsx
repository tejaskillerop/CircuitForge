import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (2.8V–5V LDO)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (I2C 0x29)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C 0x29)', shortLabel: 'SDA', type: 'digital' },
    { id: 'int', name: 'INT (GPIO1 Interrupt)', shortLabel: 'INT', type: 'output' },
    { id: 'ce', name: 'CE / GPIO0 Shutdown', shortLabel: 'CE', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 86, startOffset: 16, pitch: 18 }
);

export const vl6180xPart: PartDefinition<{ distanceMm: number }> = {
  id: 'vl6180x',
  name: 'VL6180X Short-Range ToF + ALS',
  category: 'input',
  subcategory: 'Motion, Mag & Distance',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.st.com/resource/en/datasheet/vl6180x.pdf',
  description: 'Close-range 5–200mm laser ToF proximity & ambient light sensor (I2C `0x29`).',
  pinoutNote: 'Datasheet Ref: ST VL6180X (VCC, GND, SCL, SDA, INT, CE). Distance mm slider included.',
  tags: ['vl6180x', 'tof', 'proximity', 'laser', 'ambient light', 'i2c'],
  width: 122,
  height: 86,
  defaultProps: { distanceMm: 45 },
  propertySchema: [{ key: 'distanceMm', label: 'Distance (mm)', type: 'number', min: 5, max: 200 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'ST VL6180X Time-of-Flight Proximity Sensor', partNumber: 'ADA-3316', valueLabel: '5–200mm • I2C 0x29', category: 'Sensors', approxCostUsd: 13.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, analogPin: 'int', ratio: Number(instance.props.distanceMm ?? 45) / 200, loadOhms: 360 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'VL6180X', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.8, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vcc ?? 0) > 2.6 ? `${props.distanceMm} mm` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={122} height={86} title="VL6180X" subtitle={`${instance.props.distanceMm} mm`} pcbColor="#991b1b" chipShape="lens" isRunning={isRunning} />,
};
