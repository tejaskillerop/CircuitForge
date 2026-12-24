import { PartDefinition } from '../types';
import {
  buildDualRowPins,
  buildSimplifiedMcuElements,
  GrittyDipIcBody,
  mcuLiveReading,
  runMcuLogicChecker,
  SimplePinSpec,
} from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: 'PC6', name: 'Pin 1: PC6 (RESET)', shortLabel: 'RST', type: 'digital' },
  { id: 'PD0', name: 'Pin 2: PD0 (D0 / RXD)', shortLabel: 'PD0', type: 'digital' },
  { id: 'PD1', name: 'Pin 3: PD1 (D1 / TXD)', shortLabel: 'PD1', type: 'digital' },
  { id: 'PD2', name: 'Pin 4: PD2 (D2 / INT0)', shortLabel: 'PD2', type: 'digital' },
  { id: 'PD3', name: 'Pin 5: PD3 (D3~ PWM)', shortLabel: 'PD3', type: 'pwm' },
  { id: 'PD4', name: 'Pin 6: PD4 (D4)', shortLabel: 'PD4', type: 'digital' },
  { id: 'VCC', name: 'Pin 7: VCC (1.8V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
  { id: 'GND1', name: 'Pin 8: GND', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'PB6', name: 'Pin 9: PB6 (XTAL1 16MHz)', shortLabel: 'XT1', type: 'passive' },
  { id: 'PB7', name: 'Pin 10: PB7 (XTAL2 16MHz)', shortLabel: 'XT2', type: 'passive' },
  { id: 'PD5', name: 'Pin 11: PD5 (D5~ PWM)', shortLabel: 'PD5', type: 'pwm' },
  { id: 'PD6', name: 'Pin 12: PD6 (D6~ PWM)', shortLabel: 'PD6', type: 'pwm' },
  { id: 'PD7', name: 'Pin 13: PD7 (D7)', shortLabel: 'PD7', type: 'digital' },
  { id: 'PB0', name: 'Pin 14: PB0 (D8)', shortLabel: 'PB0', type: 'digital' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'PC5', name: 'Pin 28: PC5 (A5 / SCL)', shortLabel: 'PC5', type: 'analog' },
  { id: 'PC4', name: 'Pin 27: PC4 (A4 / SDA)', shortLabel: 'PC4', type: 'analog' },
  { id: 'PC3', name: 'Pin 26: PC3 (A3)', shortLabel: 'PC3', type: 'analog' },
  { id: 'PC2', name: 'Pin 25: PC2 (A2)', shortLabel: 'PC2', type: 'analog' },
  { id: 'PC1', name: 'Pin 24: PC1 (A1)', shortLabel: 'PC1', type: 'analog' },
  { id: 'PC0', name: 'Pin 23: PC0 (A0)', shortLabel: 'PC0', type: 'analog' },
  { id: 'GND2', name: 'Pin 22: GND', shortLabel: 'GND', type: 'ground' },
  { id: 'AREF', name: 'Pin 21: AREF', shortLabel: 'AREF', type: 'analog' },
  { id: 'AVCC', name: 'Pin 20: AVCC (Analog Supply)', shortLabel: 'AVCC', type: 'power', maxV: 5.5 },
  { id: 'PB5', name: 'Pin 19: PB5 (D13 / SCK)', shortLabel: 'PB5', type: 'digital' },
  { id: 'PB4', name: 'Pin 18: PB4 (D12 / MISO)', shortLabel: 'PB4', type: 'digital' },
  { id: 'PB3', name: 'Pin 17: PB3 (D11~ / MOSI)', shortLabel: 'PB3', type: 'pwm' },
  { id: 'PB2', name: 'Pin 16: PB2 (D10~ / SS)', shortLabel: 'PB2', type: 'pwm' },
  { id: 'PB1', name: 'Pin 15: PB1 (D9~ PWM)', shortLabel: 'PB1', type: 'pwm' },
];

const WIDTH = 142;
const HEIGHT = 264;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 26, 16, 5.5, 40);

export const atmega328pBarePart: PartDefinition = {
  id: 'atmega328p-bare',
  name: 'ATmega328P + Crystal',
  category: 'brain',
  description: 'Bare ATmega328P-PU 28-pin DIP chip paired with 16 MHz crystal & 22 pF load caps.',
  pinoutNote:
    'Microchip ATmega328P-PU DIP-28 datasheet pinout (Pins 1–14 left, 28–15 right). Requires external 16 MHz crystal across PB6/PB7 for Arduino Uno clock parity. Simplified behavioral model.',
  tags: ['atmega328p', 'bare', 'dip-28', 'crystal', 'avr', 'breadboard'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { pb5High: true },
  propertySchema: [{ key: 'pb5High', label: 'PB5 (D13) HIGH (5V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'ATmega328P-PU DIP-28 + 16 MHz Crystal Kit',
    partNumber: 'ATMEGA328P-PU',
    valueLabel: 'DIP-28 + 16MHz XTAL',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 2.8,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      gndPins: ['GND1', 'GND2'],
      activeGpioPin: 'PB5',
      gpioActive: Boolean(instance.props.pb5High),
      logicVoltage: 5,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, 'VCC', 'VCC'),
  checkerRules: [
    ({ instance, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'ATmega328P',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 5,
      }),
  ],
  renderSvg: () => (
    <g>
      <GrittyDipIcBody width={WIDTH} height={HEIGHT} title="ATmega328P" subtitle="DIP-28 • 16MHz" accent="#fb923c" />
      <rect x={WIDTH / 2 - 18} y={HEIGHT - 44} width={36} height={14} rx={5} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
      <text x={WIDTH / 2} y={HEIGHT - 34} textAnchor="middle" fill="#0f172a" fontSize={6.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">16.000M</text>
    </g>
  ),
};
