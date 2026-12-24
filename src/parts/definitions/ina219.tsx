import { PartDefinition } from '../types';
import { buildSingleRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

export interface Ina219Props extends Record<string, unknown> {
  loadCurrentMa: number;
}

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.0V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (I2C Clock)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C Data)', shortLabel: 'SDA', type: 'digital' },
    { id: 'vin_neg', name: 'VIN- (Shunt Out)', shortLabel: 'IN-', type: 'passive' },
    { id: 'vin_pos', name: 'VIN+ (Shunt In)', shortLabel: 'IN+', type: 'passive' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 16, pitch: 20 }
);

export const ina219Part: PartDefinition<Ina219Props> = {
  id: 'ina219',
  name: 'INA219 I2C Power Monitor',
  category: 'input',
  description: 'High-side I2C voltage/current/power monitor (0–26V bus, 0.1Ω shunt resistor).',
  pinoutNote: 'INA219 6-pin module: VCC, GND, SCL, SDA, VIN-, VIN+. Simplified model.',
  tags: ['ina219', 'current', 'power', 'shunt', 'i2c', 'monitor', 'sensor'],
  width: 132,
  height: 88,
  defaultProps: { loadCurrentMa: 250 },
  propertySchema: [{ key: 'loadCurrentMa', label: 'Simulated Bus Current (mA)', type: 'number', unit: 'mA', min: 0, max: 3200, step: 25 }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'INA219 High-Side I2C Current/Power Sensor',
    partNumber: 'INA219B-MOD',
    valueLabel: '26V / 3.2A 0.1Ω',
    category: 'Sensors',
    approxCostUsd: 2.8,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `ina_sh_${instance.instanceId}`, nodeA: pinNetMap.vin_pos, nodeB: pinNetMap.vin_neg, resistance: 0.1, pinAId: 'vin_pos', pinBId: 'vin_neg' },
    { kind: 'resistor', id: `ina_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 10000, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: (_r, props) => ({ label: `Bus ${props.loadCurrentMa ?? 250} mA (I2C)`, status: 'normal' }),
  renderSvg: ({ instance, isRunning }) => (
    <GrittyBoardBody width={132} height={88} title="INA219" subtitle={`${String(instance.props.loadCurrentMa ?? 250)} mA`} accent="#38bdf8" bodyFill="#172542" hasUsb={false} isRunning={isRunning} />
  ),
};
