import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'state', name: 'STATE Connection LED Output', shortLabel: 'STT', type: 'output', maxV: 3.6 },
    { id: 'rxd', name: 'RXD 3.3V UART Receive In', shortLabel: 'RXD', type: 'digital', maxV: 3.6 },
    { id: 'txd', name: 'TXD 3.3V UART Transmit Out', shortLabel: 'TXD', type: 'output', maxV: 3.6 },
    { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vcc', name: 'VCC Power (3.3V–6.0V)', shortLabel: 'VCC', type: 'power', maxV: 6.0, optional: false },
    { id: 'brk', name: 'BRK / EN Disconnect / AT Pin', shortLabel: 'BRK', type: 'digital', maxV: 3.6 },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 90, startOffset: 18, pitch: 20 }
);

export const hm10BlePart: PartDefinition = {
  id: 'hm10-ble',
  name: 'HM-10 BLE 4.0 Bluetooth Module',
  category: 'ic',
  subcategory: 'Wireless & Comms',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.martyncurrey.com/hm-10-bluetooth-4ble-modules/',
  description: 'TI CC2541 Bluetooth 4.0 Low Energy UART transceiver module (3.3V logic!). Simplified BLE link.',
  pinoutNote: 'Datasheet Ref: HM-10 6-Pin Breakout (STATE, RXD, TXD, GND, VCC, BRK). RXD expects 3.3V UART!',
  tags: ['hm-10', 'ble', 'bluetooth', 'uart', 'wireless', 'cc2541'],
  width: 138,
  height: 90,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'HM-10 CC2541 BLE 4.0 Module', partNumber: 'MOD-HM10', valueLabel: 'BLE 4.0 • 3.3V UART', category: 'Wireless', approxCostUsd: 4.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `hm10_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 450, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'HM-10 BLE', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.3, maxV: 6.0 })],
  getLiveReading: (runtime) => ({ label: (runtime.pinVoltages.vcc ?? 0) >= 3.3 ? 'BLE Advertising' : 'Unpowered' }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={138} height={90} title="HM-10 BLE" subtitle="CC2541 4.0" pcbColor="#1d4ed8" chipLabel="BLE" hasAntenna ledColor="#60a5fa" isRunning={isRunning} />
  ),
};
