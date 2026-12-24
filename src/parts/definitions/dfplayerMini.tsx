import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: 'VCC', name: 'Pin 1: VCC (3.2V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.2, optional: false },
  { id: 'RX', name: 'Pin 2: UART RX (3.3V)', shortLabel: 'RX', type: 'digital', maxV: 3.6 },
  { id: 'TX', name: 'Pin 3: UART TX (3.3V)', shortLabel: 'TX', type: 'output' },
  { id: 'DAC_R', name: 'Pin 4: DAC_R Audio', shortLabel: 'DACR', type: 'analog' },
  { id: 'DAC_L', name: 'Pin 5: DAC_L Audio', shortLabel: 'DACL', type: 'analog' },
  { id: 'SPK_N', name: 'Pin 6: SPK2 (-)', shortLabel: 'SPK-', type: 'output' },
  { id: 'GND1', name: 'Pin 7: GND 1', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'SPK_P', name: 'Pin 8: SPK1 (+)', shortLabel: 'SPK+', type: 'output' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'BUSY', name: 'Pin 16: BUSY (LOW=Playing)', shortLabel: 'BUSY', type: 'output' },
  { id: 'USB_N', name: 'Pin 15: USB-', shortLabel: 'USB-', type: 'digital' },
  { id: 'USB_P', name: 'Pin 14: USB+', shortLabel: 'USB+', type: 'digital' },
  { id: 'GND2', name: 'Pin 13: GND 2', shortLabel: 'GND', type: 'ground' },
  { id: 'ADKEY2', name: 'Pin 12: ADKEY2', shortLabel: 'AD2', type: 'analog' },
  { id: 'ADKEY1', name: 'Pin 11: ADKEY1', shortLabel: 'AD1', type: 'analog' },
  { id: 'IO2', name: 'Pin 10: IO2 (Prev/Vol-)', shortLabel: 'IO2', type: 'digital' },
  { id: 'IO1', name: 'Pin 9: IO1 (Next/Vol+)', shortLabel: 'IO1', type: 'digital' },
];

const WIDTH = 148;
const HEIGHT = 180;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 16, 5.2, 500);

export const dfplayerMiniPart: PartDefinition = {
  id: 'dfplayer-mini',
  name: 'DFPlayer Mini MP3 Module',
  category: 'output',
  description: '16-pin MicroSD MP3 audio player with built-in 3W mono speaker amplifier & UART control.',
  pinoutNote: 'DFRobot DFPlayer Mini 16-pin DIP: Pins 1–8 left, Pins 16–9 right. Use a 1kΩ resistor on RX from 5V MCUs! Simplified model.',
  tags: ['dfplayer', 'mp3', 'audio', 'sd card', 'speaker', 'output'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'DFPlayer Mini MP3 Audio Module (16-Pin)',
    partNumber: 'DFR0299',
    valueLabel: '3.2–5V / 3W Amp',
    category: 'LEDs & Displays',
    approxCostUsd: 2.8,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `dfp_${instance.instanceId}`, nodeA: pinNetMap.VCC, nodeB: pinNetMap.GND1, resistance: 150, pinAId: 'VCC', pinBId: 'GND1' },
  ],
  getLiveReading: () => ({ label: 'MP3 Audio (Sim)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={WIDTH} height={HEIGHT} title="DFPlayer" subtitle="MP3 • 3W AMP" accent="#fb923c" bodyFill="#18181b" hasUsb={false} isRunning={isRunning} />
  ),
};
