import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: 'tx_vcc', name: 'TX VCC (3.5V–12V)', shortLabel: 'TX+', type: 'power', maxV: 12 },
  { id: 'tx_data', name: 'TX DATA In', shortLabel: 'TXD', type: 'digital' },
  { id: 'tx_gnd', name: 'TX GND', shortLabel: 'TX-', type: 'ground' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'rx_vcc', name: 'RX VCC (+5V)', shortLabel: 'RX+', type: 'power', maxV: 5.5 },
  { id: 'rx_data', name: 'RX DATA Out', shortLabel: 'RXD', type: 'output' },
  { id: 'rx_gnd', name: 'RX GND', shortLabel: 'RX-', type: 'ground' },
];

const WIDTH = 148;
const HEIGHT = 112;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 19, 12, 25);

export const rf433PairPart: PartDefinition = {
  id: 'rf-433-pair',
  name: '433 MHz ASK RF TX/RX Pair',
  category: 'ic',
  description: 'FS1000A transmitter + XY-MK-5V receiver 433 MHz ASK wireless link pair.',
  pinoutNote: 'FS1000A (TX: VCC, DATA, GND) + XY-MK-5V (RX: VCC, DATA, GND) = 6 pins combined. Simplified model.',
  tags: ['433mhz', 'rf', 'fs1000a', 'wireless', 'ask', 'comm'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: '433 MHz RF Transmitter + Receiver Pair (FS1000A)',
    partNumber: 'FS1000A-433',
    valueLabel: '433.92 MHz ASK',
    category: 'Communication',
    approxCostUsd: 1.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `rf433_${instance.instanceId}`, nodeA: pinNetMap.rx_vcc, nodeB: pinNetMap.rx_gnd, resistance: 1200, pinAId: 'rx_vcc', pinBId: 'rx_gnd' },
  ],
  getLiveReading: () => ({ label: '433 MHz Link (Sim)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={WIDTH} height={HEIGHT} title="433 MHz" subtitle="TX / RX PAIR" accent="#4ade80" bodyFill="#1b2a24" hasUsb={false} isRunning={isRunning} />
  ),
};
