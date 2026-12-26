import { PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildDualRowPins(
  [
    { id: 'v3_3', name: 'VCC 3.3V Supply (Max 3.6V)', shortLabel: '3V3', type: 'power', maxV: 3.6, optional: false },
    { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'cs', name: 'CS SPI Chip Select', shortLabel: 'CS', type: 'digital' },
    { id: 'si', name: 'SI / MOSI SPI Input', shortLabel: 'SI', type: 'digital' },
    { id: 'so', name: 'SO / MISO SPI Output', shortLabel: 'SO', type: 'output' },
  ] as SimplePinSpec[],
  [
    { id: 'sck', name: 'SCK SPI Clock', shortLabel: 'SCK', type: 'digital' },
    { id: 'rst', name: 'RESET Active LOW', shortLabel: 'RST', type: 'digital' },
    { id: 'int', name: 'INT Packet Interrupt', shortLabel: 'INT', type: 'output' },
    { id: 'clkout', name: 'CLKOUT 6.25MHz Clock Out', shortLabel: 'CLK', type: 'output' },
    { id: 'wol', name: 'WOL Wake-on-LAN', shortLabel: 'WOL', type: 'output' },
  ] as SimplePinSpec[],
  138,
  20,
  18
);

export const enc28j60EthernetPart: PartDefinition = {
  id: 'enc28j60-ethernet',
  name: 'ENC28J60 10BASE-T SPI Ethernet Module',
  category: 'ic',
  subcategory: 'Ethernet & CAN',
  modelQuality: 'simplified',
  datasheetUrl: 'https://ww1.microchip.com/downloads/en/devicedoc/39662c.pdf',
  description: 'Microchip ENC28J60 10Mbps SPI Ethernet interface board with RJ45 HR911105A connector (3.3V power).',
  pinoutNote: 'Datasheet Ref: ENC28J60 2x5 Header (3V3, GND, CS, SI, SO, SCK, RST, INT, CLKOUT, WOL).',
  tags: ['enc28j60', 'ethernet', 'spi', 'rj45', 'microchip', 'network'],
  width: 138,
  height: 112,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'ENC28J60 10BASE-T SPI Ethernet Board', partNumber: 'MOD-ENC28J60', valueLabel: '3.3V • 10Mbps SPI', category: 'Network', approxCostUsd: 3.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `enc28_q_${instance.instanceId}`, nodeA: pinNetMap.v3_3, nodeB: pinNetMap.gnd, resistance: 24, pinAId: 'v3_3', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'ENC28J60', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'v3_3', minV: 3.0, maxV: 3.6 })],
  getLiveReading: (runtime) => ({ label: (runtime.pinVoltages.v3_3 ?? 0) >= 3 ? '10BASE-T Link Active' : 'Offline' }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={138} height={112} title="ENC28J60" subtitle="10M Ethernet" pcbColor="#1d4ed8" chipLabel="HR9111" hasScrewTerminal isRunning={isRunning} />
  ),
};
