import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL / SCLK', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA / SDI', shortLabel: 'SDA', type: 'digital' },
    { id: 'sa0', name: 'SA0 / SDO', shortLabel: 'SA0', type: 'digital' },
    { id: 'cs', name: 'CS (SPI/I2C)', shortLabel: 'CS', type: 'digital' },
    { id: 'int', name: 'INT Interrupt', shortLabel: 'INT', type: 'output' },
    { id: 'fsync', name: 'FSYNC Sync', shortLabel: 'FSY', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 14, pitch: 15 }
);

export const mpu6500Part: PartDefinition<{ gyroDps: number }> = {
  id: 'mpu6500',
  name: 'MPU6500 6-Axis SPI/I2C IMU',
  category: 'input',
  subcategory: 'Motion, Mag & Distance',
  modelQuality: 'simplified',
  datasheetUrl: 'https://invensense.tdk.com/wp-content/uploads/2020/06/PS-MPU-6500A-01-v1.3.pdf',
  description: 'High-speed 20MHz SPI / 400kHz I2C 6-axis drone flight gyro & accelerometer.',
  pinoutNote: 'Datasheet Ref: InvenSense MPU-6500 GY-6500 8-pin module. Simplified angular rate slider.',
  tags: ['mpu6500', 'imu', 'drone', 'gyro', 'spi', 'i2c'],
  width: 132,
  height: 88,
  defaultProps: { gyroDps: 0 },
  propertySchema: [{ key: 'gyroDps', label: 'Roll Rate (°/s)', type: 'number', min: -500, max: 500 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'MPU6500 6-Axis Flight Controller IMU', partNumber: 'GY-6500', valueLabel: '3.3–5V • SPI 20MHz', category: 'Sensors', approxCostUsd: 2.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, ratio: (Number(instance.props.gyroDps ?? 0) + 500) / 1000, loadOhms: 520 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MPU6500', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.8, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vcc ?? 0) > 2.6 ? `${props.gyroDps}°/s` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={132} height={88} title="MPU6500" subtitle={`${instance.props.gyroDps}°/s SPI`} pcbColor="#1e40af" chipLabel="6500" isRunning={isRunning} />,
};
