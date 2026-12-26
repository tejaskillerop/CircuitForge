import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc_5v', name: '5V RF Transmitter Supply', shortLabel: '5V', type: 'power', maxV: 5.5, optional: false },
    { id: 'v3_3', name: '3.3V Logic Supply', shortLabel: '3V3', type: 'power', maxV: 3.6, optional: false },
    { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'rst', name: 'RST Active-LOW Reset (3.3V)', shortLabel: 'RST', type: 'digital', maxV: 3.6 },
    { id: 'nss', name: 'NSS SPI Select (3.3V)', shortLabel: 'NSS', type: 'digital', maxV: 3.6 },
    { id: 'mosi', name: 'MOSI SPI Data In (3.3V)', shortLabel: 'MO', type: 'digital', maxV: 3.6 },
    { id: 'miso', name: 'MISO SPI Data Out (3.3V)', shortLabel: 'MI', type: 'output', maxV: 3.6 },
    { id: 'sck', name: 'SCK SPI Clock (3.3V)', shortLabel: 'SCK', type: 'digital', maxV: 3.6 },
    { id: 'busy', name: 'BUSY Handshake Output (3.3V)', shortLabel: 'BSY', type: 'output', maxV: 3.6 },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 94, startOffset: 15, pitch: 15 }
);

export const pn5180NfcPart: PartDefinition = {
  id: 'pn5180-nfc',
  name: 'PN5180 Long-Range ISO15693 NFC',
  category: 'ic',
  subcategory: 'Wireless & Comms',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.nxp.com/docs/en/data-sheet/PN5180A0XX-C1-C2.pdf',
  description: 'NXP high-power ISO15693/14443 NFC frontend with BUSY SPI handshake (5V RF + 3.3V non-5V-tolerant logic!).',
  pinoutNote: 'Datasheet Ref: PN5180 Breakout (5V, 3V3, GND, RST, NSS, MOSI, MISO, SCK, BUSY).',
  tags: ['pn5180', 'nfc', 'rfid', 'iso15693', 'spi', 'nxp'],
  width: 152,
  height: 94,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'NXP PN5180 Multi-Protocol NFC Module', partNumber: 'MOD-PN5180', valueLabel: '13.56MHz • 3.3V SPI', category: 'Wireless', approxCostUsd: 9.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `pn5180_q_${instance.instanceId}`, nodeA: pinNetMap.vcc_5v, nodeB: pinNetMap.gnd, resistance: 120, pinAId: 'vcc_5v', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'PN5180 Logic', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'v3_3', minV: 2.7, maxV: 3.6 })],
  getLiveReading: (runtime) => ({ label: (runtime.pinVoltages.v3_3 ?? 0) >= 2.7 ? '13.56MHz RF Ready' : 'Needs 3.3V+5V' }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={152} height={94} title="PN5180 NFC" subtitle="ISO15693 SPI" pcbColor="#1d4ed8" chipLabel="COIL" chipShape="coil" isRunning={isRunning} />
  ),
};
