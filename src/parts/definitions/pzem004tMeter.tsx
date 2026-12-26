import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = [
  ...buildSingleRowPins(
    [
      { id: 'v5', name: '5V Opto TTL Supply', shortLabel: '5V', type: 'power', maxV: 5.5, optional: false },
      { id: 'rx', name: 'RX UART Receive', shortLabel: 'RX', type: 'digital' },
      { id: 'tx', name: 'TX UART Transmit', shortLabel: 'TX', type: 'output' },
      { id: 'gnd', name: 'GND TTL Ground', shortLabel: 'GND', type: 'ground', optional: false },
    ] as SimplePinSpec[],
    { side: 'bottom', fixedCoord: 94, startOffset: 22, pitch: 24 }
  ),
  ...buildSingleRowPins(
    [
      { id: 'ac_in1', name: 'V_IN1 Low-Volt Sense 1 (<=24V!)', shortLabel: 'IN1', type: 'passive' },
      { id: 'ac_in2', name: 'V_IN2 Low-Volt Sense 2 (<=24V!)', shortLabel: 'IN2', type: 'passive' },
    ] as SimplePinSpec[],
    { side: 'top', fixedCoord: 0, startOffset: 44, pitch: 30 }
  ),
];

export const pzem004tMeterPart: PartDefinition<{ simWatts: number }> = {
  id: 'pzem004t-meter',
  name: 'PZEM-004T v3 Energy Monitor (LV Sandbox)',
  category: 'input',
  subcategory: 'Force, Bio & Current',
  modelQuality: 'simplified',
  datasheetUrl: 'https://innovatorsguru.com/pzem-004t-v3/',
  description: 'Peacefair PZEM-004T v3 TTL Modbus-RTU power meter (STRICTLY <=24V Low-Voltage Educational Sandbox!).',
  pinoutNote: 'Datasheet Ref: PZEM-004T v3 (5V, RX, TX, GND bottom; IN1, IN2 top). LOW-VOLTAGE LAB SIMULATION ONLY.',
  tags: ['pzem-004t', 'energy', 'power-meter', 'uart', 'modbus', 'low-voltage-only'],
  width: 130,
  height: 94,
  defaultProps: { simWatts: 18 },
  propertySchema: [{ key: 'simWatts', label: 'Simulated LV Load Power (W)', type: 'number', min: 0, max: 120, step: 1 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'PZEM-004T v3 TTL Energy Monitor (LV Lab)', partNumber: 'PZEM-004T-LV', valueLabel: 'Modbus TTL <=24V Lab', category: 'Sensors', approxCostUsd: 11.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `pzem_q_${instance.instanceId}`, nodeA: pinNetMap.v5, nodeB: pinNetMap.gnd, resistance: 950, pinAId: 'v5', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'PZEM-004T TTL', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'v5', minV: 4.5, maxV: 5.5 })],
  getLiveReading: (_r, props) => ({ label: `LV Lab ${props.simWatts ?? 18}W • Modbus TTL`, status: 'warning' }),
  renderSvg: ({ instance, isRunning }) => (
    <IllustratedModuleBody width={130} height={94} title="PZEM-004T" subtitle={`LV ${instance.props.simWatts ?? 18}W`} pcbColor="#15803d" chipLabel="CT COIL" badgeText="LV LAB" ledColor="#f59e0b" hasScrewTerminal isRunning={isRunning} />
  ),
};
