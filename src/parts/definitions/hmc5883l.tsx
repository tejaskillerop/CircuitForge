import { PartDefinition } from '../types';
import { buildSingleRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

export interface Hmc5883lProps extends Record<string, unknown> {
  headingDeg: number;
}

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V–5V w/ Reg)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (I2C Clock)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C Data)', shortLabel: 'SDA', type: 'digital' },
    { id: 'drdy', name: 'DRDY (Data Ready)', shortLabel: 'DRDY', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 18, pitch: 22 }
);

export const hmc5883lPart: PartDefinition<Hmc5883lProps> = {
  id: 'hmc5883l',
  name: 'HMC5883L 3-Axis Compass',
  category: 'input',
  description: 'GY-271 3-axis digital magnetometer / compass module (0°–359° heading over I2C).',
  pinoutNote: 'GY-271 HMC5883L 5-pin module: VCC, GND, SCL, SDA, DRDY. Simplified model.',
  tags: ['hmc5883l', 'compass', 'magnetometer', 'gy-271', 'heading', 'i2c', 'sensor'],
  width: 124,
  height: 88,
  defaultProps: { headingDeg: 90 },
  propertySchema: [{ key: 'headingDeg', label: 'Magnetic Heading (°)', type: 'number', unit: '°', min: 0, max: 359, step: 5 }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'HMC5883L 3-Axis Compass Module (GY-271)',
    partNumber: 'GY-271',
    valueLabel: '0–359° I2C 0x1E',
    category: 'Sensors',
    approxCostUsd: 2.8,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `hmc_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 15000, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: (_r, props) => ({ label: `🧭 ${props.headingDeg ?? 90}° (I2C)`, status: 'normal' }),
  renderSvg: ({ instance, isRunning }) => (
    <GrittyBoardBody width={124} height={88} title="HMC5883L" subtitle={`🧭 ${String(instance.props.headingDeg ?? 90)}°`} accent="#4ade80" bodyFill="#172542" hasUsb={false} isRunning={isRunning} />
  ),
};
