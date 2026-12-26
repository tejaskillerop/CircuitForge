import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = [
  ...buildSingleRowPins(
    [
      { id: 'vcc', name: 'VCC Logic Supply (2.7V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
      { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
      { id: 'scl', name: 'SCL I2C Clock (0x40)', shortLabel: 'SCL', type: 'digital' },
      { id: 'sda', name: 'SDA I2C Data (0x40)', shortLabel: 'SDA', type: 'digital' },
      { id: 'vpu', name: 'VPU Warning Pull-Up Ref', shortLabel: 'VPU', type: 'power' },
    ] as SimplePinSpec[],
    { side: 'bottom', fixedCoord: 96, startOffset: 24, pitch: 22 }
  ),
  ...buildSingleRowPins(
    [
      { id: 'ch1_p', name: 'CH1 IN1+ High-Side Shunt', shortLabel: 'C1+', type: 'passive' },
      { id: 'ch1_n', name: 'CH1 IN1- Load Out', shortLabel: 'C1-', type: 'passive' },
      { id: 'ch2_p', name: 'CH2 IN2+ High-Side Shunt', shortLabel: 'C2+', type: 'passive' },
      { id: 'ch2_n', name: 'CH2 IN2- Load Out', shortLabel: 'C2-', type: 'passive' },
      { id: 'ch3_p', name: 'CH3 IN3+ High-Side Shunt', shortLabel: 'C3+', type: 'passive' },
      { id: 'ch3_n', name: 'CH3 IN3- Load Out', shortLabel: 'C3-', type: 'passive' },
    ] as SimplePinSpec[],
    { side: 'top', fixedCoord: 0, startOffset: 16, pitch: 20 }
  ),
];

export const ina3221Part: PartDefinition<{ shuntOhms: number }> = {
  id: 'ina3221',
  name: 'INA3221 3-Channel I2C Current Monitor',
  category: 'input',
  subcategory: 'Force, Bio & Current',
  modelQuality: 'full',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/ina3221.pdf',
  description: 'TI triple-channel 26V high-side shunt & bus voltage monitor with 3 real 0.1Ω shunts solved in MNA.',
  pinoutNote: 'Datasheet Ref: TI INA3221 Breakout (VCC, GND, SCL, SDA, VPU bottom; CH1..CH3 +/- top).',
  tags: ['ina3221', 'current', '3-channel', 'shunt', 'power', 'i2c', 'ti'],
  width: 142,
  height: 96,
  defaultProps: { shuntOhms: 0.1 },
  propertySchema: [{ key: 'shuntOhms', label: 'Shunt Resistance (Ω)', type: 'number', min: 0.01, max: 1, step: 0.01 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'TI INA3221 3-Ch I2C Current Sensor', partNumber: 'CJMCU-3221', valueLabel: '3× 0.1Ω • 26V I2C', category: 'Sensors', approxCostUsd: 3.4 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const r = Math.max(0.005, Number(instance.props.shuntOhms ?? 0.1));
    const out: MnaElement[] = [
      { kind: 'resistor', id: `ina3221_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 2200, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    for (const ch of [1, 2, 3]) {
      const pNet = pinNetMap[`ch${ch}_p`];
      const nNet = pinNetMap[`ch${ch}_n`];
      if (pNet && nNet) {
        out.push({ kind: 'resistor', id: `ina3221_s${ch}_${instance.instanceId}`, nodeA: pNet, nodeB: nNet, resistance: r, pinAId: `ch${ch}_p`, pinBId: `ch${ch}_n` });
      }
    }
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'INA3221', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.7, maxV: 5.5 })],
  getLiveReading: (runtime) => {
    const c1 = Math.abs(runtime.pinCurrents.ch1_p ?? 0) * 1000;
    const c2 = Math.abs(runtime.pinCurrents.ch2_p ?? 0) * 1000;
    return { label: `Ch1 ${c1.toFixed(0)}mA • Ch2 ${c2.toFixed(0)}mA` };
  },
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={142} height={96} title="INA3221" subtitle="3-Ch Shunt" pcbColor="#581c87" chipLabel="INA3221" isRunning={isRunning} />
  ),
};
