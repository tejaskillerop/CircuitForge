import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (2.7V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'sda', name: 'SDA (I2C 0x40)', shortLabel: 'SDA', type: 'digital' },
    { id: 'scl', name: 'SCL (I2C 0x40)', shortLabel: 'SCL', type: 'digital' },
    { id: 'vbus', name: 'VBUS (0–36V Sense)', shortLabel: 'VBS', type: 'analog' },
    { id: 'in_pos', name: 'IN+ High/Low Shunt +', shortLabel: 'IN+', type: 'passive', optional: false },
    { id: 'in_neg', name: 'IN- Shunt Out -', shortLabel: 'IN-', type: 'passive', optional: false },
    { id: 'alrt', name: 'ALRT Open-Drain Alert', shortLabel: 'ALT', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 15, pitch: 15 }
);

export const ina226Part: PartDefinition<{ shuntOhms: number }> = {
  id: 'ina226',
  name: 'INA226 36V I2C Power Monitor',
  category: 'input',
  subcategory: 'Force, Bio & Current',
  modelQuality: 'full',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/ina226.pdf',
  description: 'TI 16-bit 36V bi-directional I2C current/voltage/power sensor with 0.1Ω external shunt & VBUS.',
  pinoutNote: 'Datasheet Ref: TI INA226 (VCC, GND, SDA, SCL, VBUS, IN+, IN-, ALRT). True shunt resistor solved in MNA!',
  tags: ['ina226', 'current', 'power', 'shunt', '36v', 'i2c', 'ti'],
  width: 136,
  height: 92,
  defaultProps: { shuntOhms: 0.1 },
  propertySchema: [{ key: 'shuntOhms', label: 'Shunt Resistance (Ω)', type: 'number', min: 0.005, max: 1, step: 0.01 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'TI INA226 Bi-Directional Current/Power Module', partNumber: 'CJMCU-226', valueLabel: '0.1Ω Shunt • 36V I2C', category: 'Sensors', approxCostUsd: 3.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `ina226_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 2500, pinAId: 'vcc', pinBId: 'gnd' },
    { kind: 'resistor', id: `ina226_s_${instance.instanceId}`, nodeA: pinNetMap.in_pos, nodeB: pinNetMap.in_neg, resistance: Math.max(0.002, Number(instance.props.shuntOhms ?? 0.1)), pinAId: 'in_pos', pinBId: 'in_neg' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'INA226', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.7, maxV: 5.5 })],
  getLiveReading: (runtime) => {
    const amps = Math.abs(runtime.pinCurrents.in_pos ?? 0);
    const vbus = runtime.pinVoltages.in_pos ?? runtime.pinVoltages.vbus ?? 0;
    return { label: `${(amps * 1000).toFixed(1)} mA @ ${vbus.toFixed(2)}V` };
  },
  renderSvg: ({ runtime, isRunning }) => {
    const ma = Math.round(Math.abs(runtime.pinCurrents.in_pos ?? 0) * 1000);
    return <IllustratedModuleBody width={136} height={92} title="INA226" subtitle={isRunning ? `${ma} mA` : '0.1Ω R100'} pcbColor="#581c87" chipLabel="INA226" isRunning={isRunning} />;
  },
};
