import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: 'GND', name: 'Pin 1: GND', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'CE', name: 'Pin 3: CE (Chip Enable)', shortLabel: 'CE', type: 'digital', maxV: 5.2 },
  { id: 'SCK', name: 'Pin 5: SCK (SPI Clock)', shortLabel: 'SCK', type: 'digital', maxV: 5.2 },
  { id: 'MISO', name: 'Pin 7: MISO (3.3V Out)', shortLabel: 'MISO', type: 'output' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'VCC', name: 'Pin 2: VCC (1.9V–3.6V ONLY!)', shortLabel: '3V3', type: 'power', maxV: 3.6, optional: false },
  { id: 'CSN', name: 'Pin 4: CSN (SPI CS)', shortLabel: 'CSN', type: 'digital', maxV: 5.2 },
  { id: 'MOSI', name: 'Pin 6: MOSI (SPI Data)', shortLabel: 'MOSI', type: 'digital', maxV: 5.2 },
  { id: 'IRQ', name: 'Pin 8: IRQ Interrupt', shortLabel: 'IRQ', type: 'output' },
];

const WIDTH = 128;
const HEIGHT = 120;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 18, 3.6, 50);

export const nrf24l01Part: PartDefinition = {
  id: 'nrf24l01',
  name: 'nRF24L01+ 2.4GHz Radio',
  category: 'ic',
  description: '2.4 GHz SPI RF transceiver (VCC MUST be 1.9V–3.6V; SPI data pins are 5V tolerant).',
  pinoutNote: 'Nordic nRF24L01+ 2×4 8-pin header: 1=GND, 2=VCC(3.3V ONLY), 3=CE, 4=CSN, 5=SCK, 6=MOSI, 7=MISO, 8=IRQ. Simplified model.',
  tags: ['nrf24l01', '2.4ghz', 'rf', 'wireless', 'spi', 'transceiver'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'nRF24L01+ 2.4GHz Wireless Transceiver',
    partNumber: 'NRF24L01P',
    valueLabel: '3.3V VCC / 2Mbps SPI',
    category: 'Communication',
    approxCostUsd: 1.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `nrf_${instance.instanceId}`, nodeA: pinNetMap.VCC, nodeB: pinNetMap.GND, resistance: 280, pinAId: 'VCC', pinBId: 'GND' },
  ],
  getLiveReading: () => ({ label: '2.4GHz RF (Sim)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={WIDTH} height={HEIGHT} title="nRF24L01+" subtitle="2.4GHz • 3V3" accent="#facc15" bodyFill="#18181b" hasUsb={false} isRunning={isRunning} />
  ),
};
