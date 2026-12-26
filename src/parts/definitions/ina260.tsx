import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (2.7V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'sda', name: 'SDA (I2C 0x40)', shortLabel: 'SDA', type: 'digital' },
    { id: 'scl', name: 'SCL (I2C 0x40)', shortLabel: 'SCL', type: 'digital' },
    { id: 'in_pos', name: 'VIN+ 15A Shunt +', shortLabel: 'IN+', type: 'passive', optional: false },
    { id: 'in_neg', name: 'VIN- 15A Shunt -', shortLabel: 'IN-', type: 'passive', optional: false },
    { id: 'alrt', name: 'ALRT Interrupt', shortLabel: 'ALT', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 16, pitch: 17 }
);

export const ina260Part: PartDefinition<Record<string, never>> = {
  id: 'ina260',
  name: 'INA260 15A Current Sensor',
  category: 'input',
  subcategory: 'Force, Bio & Current',
  modelQuality: 'full',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/ina260.pdf',
  description: 'TI INA260 36V/15A high/low-side I2C current & wattage monitor with precision 2mΩ internal shunt.',
  pinoutNote: 'Datasheet Ref: TI INA260 (VCC, GND, SDA, SCL, IN+, IN-, ALRT). True 2mΩ Kelvin shunt solved in MNA!',
  tags: ['ina260', 'current', '15a', 'shunt', 'power', 'i2c', 'ti'],
  width: 134,
  height: 92,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'TI INA260 15A Integrated-Shunt I2C Monitor', partNumber: 'ADA-4226', valueLabel: '2mΩ Shunt • 36V/15A', category: 'Sensors', approxCostUsd: 9.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `ina260_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 2500, pinAId: 'vcc', pinBId: 'gnd' },
    { kind: 'resistor', id: `ina260_s_${instance.instanceId}`, nodeA: pinNetMap.in_pos, nodeB: pinNetMap.in_neg, resistance: 0.002, pinAId: 'in_pos', pinBId: 'in_neg' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'INA260', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.7, maxV: 5.5 })],
  getLiveReading: (runtime) => {
    const amps = Math.abs(runtime.pinCurrents.in_pos ?? 0);
    const volts = runtime.pinVoltages.in_pos ?? 0;
    return { label: `${amps.toFixed(2)} A • ${(amps * volts).toFixed(2)} W` };
  },
  renderSvg: ({ runtime, isRunning }) => {
    const amps = Math.abs(runtime.pinCurrents.in_pos ?? 0);
    return <IllustratedModuleBody width={134} height={92} title="INA260" subtitle={isRunning ? `${amps.toFixed(2)}A 2mΩ` : '15A / 2mΩ'} pcbColor="#18181b" hasScrewTerminal chipLabel="INA260" isRunning={isRunning} />;
  },
};
