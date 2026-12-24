import { PartDefinition } from '../types';
import {
  buildDualRowPins,
  buildSimplifiedMcuElements,
  GrittyBoardBody,
  mcuLiveReading,
  runMcuLogicChecker,
  SimplePinSpec,
} from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: 'GND_L', name: 'GND Left', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'D0', name: 'Pin 0 (RX1 / PWM)', shortLabel: '0', type: 'pwm' },
  { id: 'D1', name: 'Pin 1 (TX1 / PWM)', shortLabel: '1', type: 'pwm' },
  { id: 'D2', name: 'Pin 2 (PWM)', shortLabel: '2', type: 'pwm' },
  { id: 'D3', name: 'Pin 3 (PWM)', shortLabel: '3', type: 'pwm' },
  { id: 'D4', name: 'Pin 4 (PWM)', shortLabel: '4', type: 'pwm' },
  { id: 'D5', name: 'Pin 5 (PWM)', shortLabel: '5', type: 'pwm' },
  { id: 'D6', name: 'Pin 6 (PWM)', shortLabel: '6', type: 'pwm' },
  { id: 'D7', name: 'Pin 7 (RX2 / PWM)', shortLabel: '7', type: 'pwm' },
  { id: 'D8', name: 'Pin 8 (TX2 / PWM)', shortLabel: '8', type: 'pwm' },
  { id: 'D9', name: 'Pin 9 (PWM)', shortLabel: '9', type: 'pwm' },
  { id: 'D10', name: 'Pin 10 (CS / PWM)', shortLabel: '10', type: 'pwm' },
  { id: 'D11', name: 'Pin 11 (MOSI / PWM)', shortLabel: '11', type: 'pwm' },
  { id: 'D12', name: 'Pin 12 (MISO / PWM)', shortLabel: '12', type: 'pwm' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'VIN', name: 'VIN (3.6V–5.5V)', shortLabel: 'VIN', type: 'power', maxV: 5.5, maxMa: 1000 },
  { id: 'GND_R', name: 'GND Right', shortLabel: 'GND', type: 'ground' },
  { id: '3V3', name: '3.3V Regulator Out (250mA)', shortLabel: '3V3', type: 'power', maxV: 3.6, maxMa: 250 },
  { id: 'D23', name: 'Pin 23 (A9 / PWM)', shortLabel: '23', type: 'analog' },
  { id: 'D22', name: 'Pin 22 (A8 / PWM)', shortLabel: '22', type: 'analog' },
  { id: 'D21', name: 'Pin 21 (A7 / RX5)', shortLabel: '21', type: 'analog' },
  { id: 'D20', name: 'Pin 20 (A6 / TX5)', shortLabel: '20', type: 'analog' },
  { id: 'D19', name: 'Pin 19 (A5 / SCL0)', shortLabel: '19', type: 'analog' },
  { id: 'D18', name: 'Pin 18 (A4 / SDA0)', shortLabel: '18', type: 'analog' },
  { id: 'D17', name: 'Pin 17 (A3 / TX4)', shortLabel: '17', type: 'analog' },
  { id: 'D16', name: 'Pin 16 (A2 / RX4)', shortLabel: '16', type: 'analog' },
  { id: 'D15', name: 'Pin 15 (A1 / PWM)', shortLabel: '15', type: 'analog' },
  { id: 'D14', name: 'Pin 14 (A0 / PWM)', shortLabel: '14', type: 'analog' },
  { id: 'D13', name: 'Pin 13 (SCK / Built-in LED)', shortLabel: '13', type: 'pwm' },
];

const WIDTH = 152;
const HEIGHT = 276;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 16, 3.6, 10);

export const teensy40Part: PartDefinition = {
  id: 'teensy-40',
  name: 'Teensy 4.0',
  category: 'brain',
  description: '600 MHz ARM Cortex-M7 i.MX RT1062 28-pin edge header. Strictly 3.3V I/O (NOT 5V tolerant)!',
  pinoutNote:
    'PJRC Teensy 4.0 28 outer edge pins (14 left + 14 right; bottom pads 24–33 excluded). All digital/analog pins are strictly 3.3V — 5V immediately damages i.MX RT1062. Simplified behavioral model.',
  tags: ['teensy', 'teensy 4.0', 'cortex-m7', '600mhz', '3.3v', 'audio'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { d13High: true },
  propertySchema: [{ key: 'd13High', label: 'Pin 13 LED HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'PJRC Teensy 4.0 (i.MX RT1062)',
    partNumber: 'TEENSY40',
    valueLabel: '3.3V ONLY / 600MHz M7',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 23.8,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: 'VIN',
      vcc33Pin: '3V3',
      gndPins: ['GND_L', 'GND_R'],
      activeGpioPin: 'D13',
      gpioActive: Boolean(instance.props.d13High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V3', '3V3'),
  checkerRules: [
    ({ instance, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'Teensy 4.0',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 3.3,
        adcMaxVoltage: 3.3,
        maxPinCurrentMa: 10,
      }),
  ],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={WIDTH}
      height={HEIGHT}
      title="Teensy 4.0"
      subtitle="600MHz • 3.3V ONLY"
      accent="#4ade80"
      bodyFill="#142921"
      icLabel="RT1062"
      isRunning={isRunning}
    />
  ),
};
