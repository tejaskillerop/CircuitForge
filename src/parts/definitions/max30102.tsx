import { PartDefinition } from '../types';
import { buildSingleRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

export interface Max30102Props extends Record<string, unknown> {
  heartRateBpm: number;
}

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN (3.3V–5V)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: 'scl', name: 'SCL (I2C Clock)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C Data)', shortLabel: 'SDA', type: 'digital' },
    { id: 'int', name: 'INT! (FIFO Ready)', shortLabel: 'INT', type: 'output' },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 18, pitch: 22 }
);

export const max30102Part: PartDefinition<Max30102Props> = {
  id: 'max30102',
  name: 'MAX30102 Pulse Oximeter',
  category: 'input',
  description: 'Optical heart-rate & SpO2 pulse oximeter sensor over I2C (Red + IR LEDs).',
  pinoutNote: 'MAX30102 5-pin module: VIN, SCL, SDA, INT, GND. Simplified model.',
  tags: ['max30102', 'pulse', 'heart rate', 'spo2', 'biometric', 'i2c', 'sensor'],
  width: 124,
  height: 88,
  defaultProps: { heartRateBpm: 72 },
  propertySchema: [{ key: 'heartRateBpm', label: 'Heart Rate (BPM)', type: 'number', unit: 'BPM', min: 40, max: 180, step: 2 }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'MAX30102 Pulse Oximeter & Heart Rate Sensor',
    partNumber: 'MAX30102-MOD',
    valueLabel: 'Red+IR I2C 0x57',
    category: 'Sensors',
    approxCostUsd: 3.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `max30_${instance.instanceId}`, nodeA: pinNetMap.vin, nodeB: pinNetMap.gnd, resistance: 450, pinAId: 'vin', pinBId: 'gnd' },
  ],
  getLiveReading: (_r, props) => ({ label: `♥ ${props.heartRateBpm ?? 72} BPM`, status: 'normal' }),
  renderSvg: ({ instance, isRunning }) => (
    <GrittyBoardBody width={124} height={88} title="MAX30102" subtitle={`♥ ${String(instance.props.heartRateBpm ?? 72)} BPM`} accent="#ef4444" bodyFill="#3b161e" hasUsb={false} isRunning={isRunning} />
  ),
};
