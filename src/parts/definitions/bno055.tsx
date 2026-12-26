import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN (3.3V–5V LDO)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: '3vo', name: '3VO Out (3.3V)', shortLabel: '3V3', type: 'power', maxV: 3.6 },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'sda', name: 'SDA (I2C 0x28)', shortLabel: 'SDA', type: 'digital' },
    { id: 'scl', name: 'SCL (I2C 0x28)', shortLabel: 'SCL', type: 'digital' },
    { id: 'rst', name: 'RST Reset', shortLabel: 'RST', type: 'digital' },
    { id: 'int', name: 'INT Interrupt', shortLabel: 'INT', type: 'output' },
    { id: 'adr', name: 'ADR (0x28/0x29)', shortLabel: 'ADR', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 15, pitch: 15 }
);

export const bno055Part: PartDefinition<{ headingDeg: number }> = {
  id: 'bno055',
  name: 'BNO055 9-DOF Fusion IMU',
  category: 'input',
  subcategory: 'Motion, Mag & Distance',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.bosch-sensortec.com/media/boschsensortec/downloads/datasheets/bst-bno055-ds000.pdf',
  description: 'Bosch 9-axis smart sensor fusion IMU outputting quaternions & Euler heading directly.',
  pinoutNote: 'Datasheet Ref: Bosch BNO055 8-pin carrier (VIN, 3VO, GND, SDA, SCL, RST, INT, ADR). Heading slider included.',
  tags: ['bno055', 'bosch', 'imu', 'fusion', 'quaternion', 'orientation'],
  width: 136,
  height: 92,
  defaultProps: { headingDeg: 180 },
  propertySchema: [{ key: 'headingDeg', label: 'Compass Heading (°)', type: 'number', min: 0, max: 359 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Bosch BNO055 9-DOF Absolute Orientation Breakout', partNumber: 'ADA-2472', valueLabel: '3.3–5V • Fusion I2C', category: 'Sensors', approxCostUsd: 29.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vin', ratio: Number(instance.props.headingDeg ?? 180) / 360, loadOhms: 210 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'BNO055 IMU', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 3.0, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vin ?? 0) > 2.8 ? `Heading ${props.headingDeg}°` : 'Unpowered' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={136} height={92} title="BNO055" subtitle={`HDG ${instance.props.headingDeg}°`} pcbColor="#1e3a8a" chipLabel="BNO055" isRunning={isRunning} />,
};
