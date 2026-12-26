import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'v3_3', name: '3V3 Supply (3.0V–3.6V MAX!)', shortLabel: '3V3', type: 'power', maxV: 3.6, optional: false },
    { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'mosi', name: 'MOSI SPI Data In', shortLabel: 'MO', type: 'digital' },
    { id: 'miso', name: 'MISO SPI Data Out', shortLabel: 'MI', type: 'output' },
    { id: 'sclk', name: 'SCLK SPI Clock', shortLabel: 'SCK', type: 'digital' },
    { id: 'cs', name: 'CS Chip Select', shortLabel: 'CS', type: 'digital' },
    { id: 'rst', name: 'RST Reset (Active LOW)', shortLabel: 'RST', type: 'digital' },
    { id: 'int', name: 'INT Socket Interrupt Out', shortLabel: 'INT', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 94, startOffset: 15, pitch: 16 }
);

export const w5500EthernetPart: PartDefinition = {
  id: 'w5500-ethernet',
  name: 'W5500 Hardware TCP/IP SPI Ethernet',
  category: 'ic',
  subcategory: 'Ethernet & CAN',
  modelQuality: 'simplified',
  datasheetUrl: 'https://docs.wiznet.io/Product/iEthernet/W5500/datasheet',
  description: 'WIZnet W5500 USR-ES1 hardwired TCP/IP SPI Ethernet RJ45 module (3.3V power strictly!).',
  pinoutNote: 'Datasheet Ref: USR-ES1 W5500 (3V3, GND, MOSI, MISO, SCLK, CS, RST, INT).',
  tags: ['w5500', 'ethernet', 'rj45', 'tcp', 'wiznet', 'spi', 'network'],
  width: 146,
  height: 94,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'W5500 USR-ES1 SPI Ethernet Module', partNumber: 'USR-ES1', valueLabel: '10/100 Ethernet • 3.3V', category: 'Network', approxCostUsd: 4.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `w5500_q_${instance.instanceId}`, nodeA: pinNetMap.v3_3, nodeB: pinNetMap.gnd, resistance: 28, pinAId: 'v3_3', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'W5500 USR-ES1', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'v3_3', minV: 3.0, maxV: 3.6 })],
  getLiveReading: (runtime) => ({ label: (runtime.pinVoltages.v3_3 ?? 0) >= 3 ? '100BASE-TX Link Up' : 'Offline' }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={146} height={94} title="W5500 LAN" subtitle="TCP/IP 3.3V" pcbColor="#15803d" chipLabel="RJ45" hasScrewTerminal isRunning={isRunning} />
  ),
};
