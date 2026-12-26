import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN (3.3V–5V)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'sda', name: 'SDA / SDI', shortLabel: 'SDA', type: 'digital' },
    { id: 'scl', name: 'SCL / SPC', shortLabel: 'SCL', type: 'digital' },
    { id: 'sdo', name: 'SDO / SA0', shortLabel: 'SDO', type: 'digital' },
    { id: 'cs', name: 'CS Chip Select', shortLabel: 'CS', type: 'digital' },
    { id: 'int1', name: 'INT1 Step/Tap', shortLabel: 'INT1', type: 'output' },
    { id: 'int2', name: 'INT2 Interrupt', shortLabel: 'INT2', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 90, startOffset: 15, pitch: 15 }
);

export const lsm6ds3Part: PartDefinition<{ accelG: number }> = {
  id: 'lsm6ds3',
  name: 'LSM6DS3 6-Axis IMU',
  category: 'input',
  subcategory: 'Motion, Mag & Distance',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.st.com/resource/en/datasheet/lsm6ds3.pdf',
  description: 'ST 6-axis IMU with built-in hardware pedometer step detector and freefall interrupts (`0x6A`).',
  pinoutNote: 'Datasheet Ref: ST LSM6DS3 (VIN, GND, SDA, SCL, SDO, CS, INT1, INT2). Simplified G-force slider model.',
  tags: ['lsm6ds3', 'st', 'imu', 'accelerometer', 'gyro', 'i2c', 'spi'],
  width: 136,
  height: 90,
  defaultProps: { accelG: 1.0 },
  propertySchema: [{ key: 'accelG', label: 'Acceleration (g)', type: 'number', min: -8, max: 8, step: 0.2 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'LSM6DS3 6-Axis IMU Breakout', partNumber: 'SF-13339', valueLabel: '3.3–5V • I2C/SPI', category: 'Sensors', approxCostUsd: 9.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vin', ratio: (Number(instance.props.accelG ?? 1) + 8) / 16, analogPin: 'int1', loadOhms: 800 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'LSM6DS3', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 2.0, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vin ?? 0) > 2.0 ? `${props.accelG}g 6-DOF` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={136} height={90} title="LSM6DS3" subtitle={`${instance.props.accelG}g • 0x6A`} pcbColor="#991b1b" chipLabel="LSM6" isRunning={isRunning} />,
};
