import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN (2.8V–5V LDO)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'sda', name: 'SDA (I2C Data 0x29)', shortLabel: 'SDA', type: 'digital' },
    { id: 'scl', name: 'SCL (I2C Clock 0x29)', shortLabel: 'SCL', type: 'digital' },
    { id: 'xshut', name: 'XSHUT Shutdown', shortLabel: 'SHDN', type: 'digital' },
    { id: 'gpio1', name: 'GPIO1 Data Ready Int', shortLabel: 'INT', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 16, pitch: 18 }
);

export const vl53l1xPart: PartDefinition<{ distanceMm: number }> = {
  id: 'vl53l1x',
  name: 'VL53L1X 4m ToF Laser Sensor',
  category: 'input',
  subcategory: 'Motion, Mag & Distance',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.st.com/resource/en/datasheet/vl53l1x.pdf',
  description: 'ST 940nm laser Time-of-Flight long-range distance sensor (`4cm–400cm`, I2C `0x29`).',
  pinoutNote: 'Datasheet Ref: ST VL53L1X (VIN, GND, SDA, SCL, XSHUT, GPIO1). Distance mm slider included.',
  tags: ['vl53l1x', 'tof', 'laser', 'lidar', 'distance', 'i2c'],
  width: 122,
  height: 88,
  defaultProps: { distanceMm: 850 },
  propertySchema: [{ key: 'distanceMm', label: 'Target Distance (mm)', type: 'number', min: 40, max: 4000 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'VL53L1X 4m Laser Time-of-Flight Breakout', partNumber: 'ADA-3967', valueLabel: '40–4000 mm • I2C', category: 'Sensors', approxCostUsd: 14.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vin', ratio: Number(instance.props.distanceMm ?? 850) / 4000, analogPin: 'gpio1', loadOhms: 250 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'VL53L1X', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 2.8, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vin ?? 0) > 2.6 ? `${props.distanceMm} mm` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={122} height={88} title="VL53L1X" subtitle={`${instance.props.distanceMm} mm`} pcbColor="#581c87" chipShape="lens" isRunning={isRunning} />,
};
