import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: 'VCC', name: '3V3 (1.8V–3.7V ONLY!)', shortLabel: '3V3', type: 'power', maxV: 3.7, optional: false },
  { id: 'GND', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'RST', name: 'RESET (3.3V)', shortLabel: 'RST', type: 'digital', maxV: 3.6 },
  { id: 'DIO0', name: 'DIO0 (Tx/Rx Done)', shortLabel: 'DIO0', type: 'output' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'NSS', name: 'NSS / CS (SPI)', shortLabel: 'NSS', type: 'digital', maxV: 3.6 },
  { id: 'MOSI', name: 'MOSI (SPI)', shortLabel: 'MOSI', type: 'digital', maxV: 3.6 },
  { id: 'MISO', name: 'MISO (SPI)', shortLabel: 'MISO', type: 'output' },
  { id: 'SCK', name: 'SCK (SPI)', shortLabel: 'SCK', type: 'digital', maxV: 3.6 },
];

const WIDTH = 132;
const HEIGHT = 120;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 18, 3.6, 120);

export const loraSx1278Part: PartDefinition = {
  id: 'lora-sx1278',
  name: 'LoRa SX1278 (Ra-02 433MHz)',
  category: 'ic',
  description: 'Long-range LoRa spread-spectrum 433 MHz SPI transceiver (strictly 3.3V!).',
  pinoutNote: 'Ai-Thinker Ra-02 SX1278 8-pin core interface (3V3, GND, RST, DIO0, NSS, MOSI, MISO, SCK). Simplified model.',
  tags: ['lora', 'sx1278', 'ra-02', '433mhz', 'long range', 'spi', 'wireless'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Ra-02 SX1278 433MHz LoRa Module',
    partNumber: 'RA-02-SX1278',
    valueLabel: '3.3V SPI / +20dBm',
    category: 'Communication',
    approxCostUsd: 5.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `lora_${instance.instanceId}`, nodeA: pinNetMap.VCC, nodeB: pinNetMap.GND, resistance: 120, pinAId: 'VCC', pinBId: 'GND' },
  ],
  getLiveReading: () => ({ label: 'LoRa 433MHz (Sim)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={WIDTH} height={HEIGHT} title="SX1278" subtitle="LoRa 433 • 3V3" accent="#fb923c" bodyFill="#1e2430" hasUsb={false} isRunning={isRunning} />
  ),
};
