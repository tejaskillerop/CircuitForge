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
  { id: 'PB5', name: 'Pin 1: PB5 / RESET / dW / ADC0', shortLabel: 'RST', type: 'digital' },
  { id: 'PB3', name: 'Pin 2: PB3 / XTAL1 / ADC3', shortLabel: 'PB3', type: 'analog' },
  { id: 'PB4', name: 'Pin 3: PB4 / XTAL2 / ADC2', shortLabel: 'PB4', type: 'analog' },
  { id: 'GND', name: 'Pin 4: GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'VCC', name: 'Pin 8: VCC (2.7V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, maxMa: 200, optional: false },
  { id: 'PB2', name: 'Pin 7: PB2 / SCK / SCL / ADC1', shortLabel: 'PB2', type: 'analog' },
  { id: 'PB1', name: 'Pin 6: PB1 / MISO / OC0B PWM', shortLabel: 'PB1', type: 'pwm' },
  { id: 'PB0', name: 'Pin 5: PB0 / MOSI / SDA / OC0A PWM', shortLabel: 'PB0', type: 'pwm' },
];

const WIDTH = 104;
const HEIGHT = 108;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 26, 20, 5.5, 40);

export const attiny85Part: PartDefinition = {
  id: 'attiny85',
  name: 'ATtiny85 (DIP-8)',
  category: 'brain',
  description: 'Tiny 8-pin AVR microcontroller with 6 I/O pins, 2× PWM, and 4× 10-bit ADC (1.8V–5.5V).',
  pinoutNote:
    'Microchip ATtiny85-20PU DIP-8 datasheet pinout: Pin 1=PB5/RESET, 2=PB3, 3=PB4, 4=GND, 5=PB0, 6=PB1, 7=PB2, 8=VCC. Simplified behavioral model.',
  tags: ['attiny85', 'avr', 'dip-8', 'microcontroller', '8-pin'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { pb0High: true },
  propertySchema: [{ key: 'pb0High', label: 'PB0 (Pin 5) HIGH (5V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'ATtiny85-20PU 8-Bit AVR MCU (DIP-8)',
    partNumber: 'ATTINY85-20PU',
    valueLabel: '8KB Flash / 2.7–5.5V',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 1.4,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      gndPins: ['GND'],
      activeGpioPin: 'PB0',
      gpioActive: Boolean(instance.props.pb0High),
      logicVoltage: 5,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, 'VCC', 'VCC'),
  checkerRules: [
    ({ instance, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'ATtiny85',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 5,
      }),
  ],
  renderSvg: () => (
    <GrittyDipIcBody width={WIDTH} height={HEIGHT} title="ATtiny85" subtitle="DIP-8 AVR" accent="#fb923c" />
  ),
};
