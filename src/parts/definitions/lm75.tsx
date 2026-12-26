import { PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, GrittyDipIcBody } from '../helpers/illustratedParts';

const LEFT: SimplePinSpec[] = [
  { id: 'sda', name: 'SDA (I2C Data)', shortLabel: 'SDA', type: 'digital' },
  { id: 'scl', name: 'SCL (I2C Clock)', shortLabel: 'SCL', type: 'digital' },
  { id: 'os', name: 'OS Overtemperature Shutdown', shortLabel: 'OS', type: 'output' },
  { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
];
const RIGHT: SimplePinSpec[] = [
  { id: 'vcc', name: 'VCC (2.8V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
  { id: 'a0', name: 'A0 Address Bit 0', shortLabel: 'A0', type: 'digital' },
  { id: 'a1', name: 'A1 Address Bit 1', shortLabel: 'A1', type: 'digital' },
  { id: 'a2', name: 'A2 Address Bit 2', shortLabel: 'A2', type: 'digital' },
];
// Note: match datasheet research order: sda, scl, os, gnd, a2, a1, a0, vcc
const RIGHT_DESC = [...RIGHT].reverse();
const W = 94;
const H = 86;
const PINS = buildDualRowPins(LEFT, RIGHT_DESC, W, 18, 17, 5.5, 10);

export const lm75Part: PartDefinition<{ tempC: number; tripC: number }> = {
  id: 'lm75',
  name: 'LM75A I2C Temp & Watchdog',
  category: 'input',
  subcategory: 'Temp & Weather',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.nxp.com/docs/en/data-sheet/LM75B.pdf',
  description: '8-pin I2C temperature sensor & programmable thermal watchdog (`OS` trips LOW above threshold).',
  pinoutNote: 'Datasheet Ref: NXP LM75B / LM75A 8-pin (`sda, scl, os, gnd, a2, a1, a0, vcc`). OS pulls LOW on overtemperature.',
  tags: ['lm75', 'lm75a', 'temperature', 'watchdog', 'i2c', 'thermostat'],
  width: W,
  height: H,
  defaultProps: { tempC: 45, tripC: 60 },
  propertySchema: [
    { key: 'tempC', label: 'Current Temp (°C)', type: 'number', min: -25, max: 125 },
    { key: 'tripC', label: 'OS Trip Threshold (°C)', type: 'number', min: 20, max: 110 },
  ],
  pins: PINS,
  bomSpec: () => ({ partName: 'LM75A / LM75B I2C Digital Thermal Sensor', partNumber: 'LM75AIM', valueLabel: '2.8–5.5V • I2C + OS', category: 'Sensors', approxCostUsd: 1.8 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const tripped = Number(instance.props.tempC ?? 45) >= Number(instance.props.tripC ?? 60);
    return [
      { kind: 'resistor', id: `lm75_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1200, pinAId: 'vcc', pinBId: 'gnd' },
      { kind: 'voltage_source', id: `lm75_os_${instance.instanceId}`, posNode: pinNetMap.os, negNode: pinNetMap.gnd, voltage: tripped ? 0.1 : 3.3, seriesResistance: 40, posPinId: 'os' },
    ];
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'LM75A', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.8, maxV: 5.5 })],
  getLiveReading: (runtime, props) => {
    const tripped = Number(props.tempC ?? 45) >= Number(props.tripC ?? 60);
    return { label: (runtime.pinVoltages.vcc ?? 0) > 2.5 ? `${props.tempC}°C ${tripped ? 'TRIP!' : 'OK'}` : 'Off', status: tripped ? 'warning' : 'normal' };
  },
  renderSvg: ({ instance }) => <GrittyDipIcBody width={W} height={H} title="LM75A" subtitle={`${instance.props.tempC}°C / T=${instance.props.tripC}`} accent="#38bdf8" />,
};
