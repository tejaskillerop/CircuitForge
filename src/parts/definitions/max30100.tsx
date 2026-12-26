import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN Supply (3.3V–5V)', shortLabel: 'VIN', type: 'power', maxV: 5.5, optional: false },
    { id: 'scl', name: 'SCL I2C Clock (0x57)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA I2C Data (0x57)', shortLabel: 'SDA', type: 'digital' },
    { id: 'int', name: 'INT Ready Interrupt (Open-Drain)', shortLabel: 'INT', type: 'output' },
    { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 90, startOffset: 20, pitch: 20 }
);

export const max30100Part: PartDefinition<{ heartRateBpm: number; spo2Pct: number }> = {
  id: 'max30100',
  name: 'MAX30100 Pulse Oximeter & Heart Rate',
  category: 'input',
  subcategory: 'Force, Bio & Current',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.analog.com/media/en/technical-documentation/data-sheets/MAX30100.pdf',
  description: 'Optical Red+IR LED pulse oximetry & heart-rate I2C sensor (GY-MAX30100 module, simplified).',
  pinoutNote: 'Datasheet Ref: GY-MAX30100 5-pin (VIN, SCL, SDA, INT, GND). Generic boards may need 4.7kΩ pull-ups to 3.3V.',
  tags: ['max30100', 'heart-rate', 'spo2', 'oximeter', 'bio', 'i2c'],
  width: 120,
  height: 90,
  defaultProps: { heartRateBpm: 72, spo2Pct: 98 },
  propertySchema: [
    { key: 'heartRateBpm', label: 'Heart Rate (BPM)', type: 'number', min: 40, max: 200, step: 1 },
    { key: 'spo2Pct', label: 'SpO2 (%)', type: 'number', min: 70, max: 100, step: 1 },
  ],
  pins: PINS,
  bomSpec: () => ({ partName: 'GY-MAX30100 Pulse Oximeter Module', partNumber: 'MOD-MAX30100', valueLabel: '3.3–5V • I2C', category: 'Sensors', approxCostUsd: 3.2 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `max30100_q_${instance.instanceId}`, nodeA: pinNetMap.vin, nodeB: pinNetMap.gnd, resistance: 280, pinAId: 'vin', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MAX30100', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 3.0, maxV: 5.5 })],
  getLiveReading: (_r, props) => ({ label: `${props.heartRateBpm ?? 72} BPM • ${props.spo2Pct ?? 98}% SpO2` }),
  renderSvg: ({ isRunning, instance }) => (
    <IllustratedModuleBody width={120} height={90} title="MAX30100" subtitle={`${instance.props.heartRateBpm ?? 72} BPM`} pcbColor="#15803d" chipLabel="IR+RED" chipShape="lens" ledColor="#ef4444" isRunning={isRunning} />
  ),
};
