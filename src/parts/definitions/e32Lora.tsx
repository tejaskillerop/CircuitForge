import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'm0', name: 'M0 Mode Bit 0 (Pull LOW/HIGH)', shortLabel: 'M0', type: 'digital', maxV: 3.6 },
    { id: 'm1', name: 'M1 Mode Bit 1 (Pull LOW/HIGH)', shortLabel: 'M1', type: 'digital', maxV: 3.6 },
    { id: 'rxd', name: 'RXD 3.3V UART Receive', shortLabel: 'RXD', type: 'digital', maxV: 3.6 },
    { id: 'txd', name: 'TXD 3.3V UART Transmit', shortLabel: 'TXD', type: 'output', maxV: 3.6 },
    { id: 'aux', name: 'AUX Busy Status Out', shortLabel: 'AUX', type: 'output', maxV: 3.6 },
    { id: 'vcc', name: 'VCC Supply (2.3V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 16, pitch: 18 }
);

export const e32LoraPart: PartDefinition = {
  id: 'e32-lora',
  name: 'E32-433T20D Ebyte UART LoRa Module',
  category: 'ic',
  subcategory: 'Wireless & Comms',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.cdebyte.com/products/E32-433T20D',
  description: 'Ebyte SX1278 433MHz 100mW transparent UART LoRa wireless module (3km range, M0/M1 mode select).',
  pinoutNote: 'Datasheet Ref: E32 7-pin (M0, M1, RXD, TXD, AUX, VCC, GND). Do not float M0/M1!',
  tags: ['e32', 'lora', '433mhz', 'sx1278', 'ebyte', 'uart', 'wireless'],
  width: 144,
  height: 92,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'Ebyte E32-433T20D 433MHz LoRa Module', partNumber: 'E32-433T20D', valueLabel: '433MHz 20dBm UART', category: 'Wireless', approxCostUsd: 7.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `e32_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 120, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'E32 LoRa', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.3, maxV: 5.5 })],
  getLiveReading: (runtime) => ({ label: (runtime.pinVoltages.vcc ?? 0) >= 2.3 ? '433MHz Transparent Ready' : 'Offline' }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={144} height={92} title="E32 LoRa" subtitle="433MHz UART" pcbColor="#166534" chipLabel="SX1278" hasAntenna isRunning={isRunning} />
  ),
};
