import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC High-Current 5V (2A Peak!)', shortLabel: 'VCC', type: 'power', maxV: 10, optional: false },
    { id: 'gnd', name: 'GND Common Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'txd', name: 'TXD UART Transmit Out', shortLabel: 'TXD', type: 'output' },
    { id: 'rxd', name: 'RXD UART Receive In', shortLabel: 'RXD', type: 'digital' },
    { id: 'pwrkey', name: 'PWRKEY Pulse LOW 1s to Boot', shortLabel: 'PWR', type: 'digital' },
    { id: 'ri', name: 'RI Ring/SMS Interrupt Out', shortLabel: 'RI', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 94, startOffset: 18, pitch: 20 }
);

export const sim7600LtePart: PartDefinition = {
  id: 'sim7600-lte',
  name: 'SIM7600 4G LTE + GNSS Cellular Modem',
  category: 'ic',
  subcategory: 'Wireless & Comms',
  modelQuality: 'simplified',
  datasheetUrl: 'https://simcom.ee/documents/SIM7600E/',
  description: 'SIMCom 4G LTE Cat-4 + GPS cellular breakout module (requires dedicated 5V 2A supply!).',
  pinoutNote: 'Datasheet Ref: SIM7600 Breakout (VCC, GND, TXD, RXD, PWRKEY, RI).',
  tags: ['sim7600', '4g', 'lte', 'cellular', 'gsm', 'gps', 'iot'],
  width: 140,
  height: 94,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'SIM7600E 4G LTE Cellular Breakout', partNumber: 'MOD-SIM7600', valueLabel: '4G LTE • 5V 2A Peak', category: 'Wireless', approxCostUsd: 38.0 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `sim7600_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 28, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'SIM7600 4G', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.5, maxV: 10 })],
  getLiveReading: (runtime) => ({ label: (runtime.pinVoltages.vcc ?? 0) >= 4.5 ? 'LTE Modem Active' : 'Low Supply' }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={140} height={94} title="SIM7600" subtitle="4G LTE + GPS" pcbColor="#115e59" chipLabel="SIM7600" hasAntenna ledColor="#ef4444" isRunning={isRunning} />
  ),
};
