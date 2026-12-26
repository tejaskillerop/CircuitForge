import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V–5V LDO)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (I2C/SPI Clock)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C/SPI Data)', shortLabel: 'SDA', type: 'digital' },
    { id: 'eda', name: 'EDA (Aux I2C SDA)', shortLabel: 'EDA', type: 'digital' },
    { id: 'ecl', name: 'ECL (Aux I2C SCL)', shortLabel: 'ECL', type: 'digital' },
    { id: 'ad0', name: 'AD0 / SDO (0x68/0x69)', shortLabel: 'AD0', type: 'digital' },
    { id: 'int', name: 'INT Interrupt', shortLabel: 'INT', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 14, pitch: 15 }
);

export const mpu9250Part: PartDefinition<{ pitchDeg: number }> = {
  id: 'mpu9250',
  name: 'MPU9250 9-Axis IMU',
  category: 'input',
  subcategory: 'Motion, Mag & Distance',
  modelQuality: 'simplified',
  datasheetUrl: 'https://invensense.tdk.com/wp-content/uploads/2015/02/PS-MPU-9250A-01-v1.1.pdf',
  description: '9-DOF IMU combining 3-axis accelerometer, gyroscope, and AK8963 magnetometer (`0x68`).',
  pinoutNote: 'Datasheet Ref: InvenSense MPU-9250 GY-9250 8-pin I2C carrier. Tilt slider controls simulated attitude.',
  tags: ['mpu9250', 'imu', '9-axis', 'gyro', 'magnetometer', 'i2c'],
  width: 132,
  height: 88,
  defaultProps: { pitchDeg: 15 },
  propertySchema: [{ key: 'pitchDeg', label: 'Simulated Pitch Angle (°)', type: 'number', min: -90, max: 90 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'MPU9250 9-Axis Gyro+Accel+Mag Module', partNumber: 'GY-9250', valueLabel: '3.3–5V • I2C 0x68', category: 'Sensors', approxCostUsd: 6.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, ratio: (Number(instance.props.pitchDeg ?? 0) + 90) / 180, analogPin: 'int', loadOhms: 480 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MPU9250 IMU', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.8, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vcc ?? 0) > 2.5 ? `9-DOF • ${props.pitchDeg}°` : 'Unpowered' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={132} height={88} title="MPU9250" subtitle={`${instance.props.pitchDeg}° 9-AXIS`} pcbColor="#1d4ed8" chipLabel="9250" isRunning={isRunning} />,
};
