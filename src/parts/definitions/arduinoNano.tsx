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
  { id: 'D13', name: 'D13 (SCK / Built-in LED)', shortLabel: 'D13', type: 'digital' },
  { id: '3V3', name: '3.3V Regulated Out', shortLabel: '3V3', type: 'power', maxV: 3.6, maxMa: 50 },
  { id: 'AREF', name: 'AREF Analog Reference', shortLabel: 'AREF', type: 'analog' },
  { id: 'A0', name: 'A0 (PC0)', shortLabel: 'A0', type: 'analog' },
  { id: 'A1', name: 'A1 (PC1)', shortLabel: 'A1', type: 'analog' },
  { id: 'A2', name: 'A2 (PC2)', shortLabel: 'A2', type: 'analog' },
  { id: 'A3', name: 'A3 (PC3)', shortLabel: 'A3', type: 'analog' },
  { id: 'A4', name: 'A4 (SDA)', shortLabel: 'A4', type: 'analog' },
  { id: 'A5', name: 'A5 (SCL)', shortLabel: 'A5', type: 'analog' },
  { id: 'A6', name: 'A6 (Analog Input-Only)', shortLabel: 'A6', type: 'analog' },
  { id: 'A7', name: 'A7 (Analog Input-Only)', shortLabel: 'A7', type: 'analog' },
  { id: '5V', name: '5V Power Rail', shortLabel: '5V', type: 'power', maxV: 5.5, maxMa: 500 },
  { id: 'RST2', name: 'RESET Left', shortLabel: 'RST', type: 'digital' },
  { id: 'GND2', name: 'GND Left', shortLabel: 'GND', type: 'ground' },
  { id: 'VIN', name: 'VIN (7V–12V Unregulated)', shortLabel: 'VIN', type: 'power', maxV: 12, maxMa: 800 },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'D12', name: 'D12 (MISO)', shortLabel: 'D12', type: 'digital' },
  { id: 'D11', name: 'D11~ (PWM / MOSI)', shortLabel: 'D11~', type: 'pwm' },
  { id: 'D10', name: 'D10~ (PWM / SS)', shortLabel: 'D10~', type: 'pwm' },
  { id: 'D9', name: 'D9~ (PWM)', shortLabel: 'D9~', type: 'pwm' },
  { id: 'D8', name: 'D8', shortLabel: 'D8', type: 'digital' },
  { id: 'D7', name: 'D7', shortLabel: 'D7', type: 'digital' },
  { id: 'D6', name: 'D6~ (PWM)', shortLabel: 'D6~', type: 'pwm' },
  { id: 'D5', name: 'D5~ (PWM)', shortLabel: 'D5~', type: 'pwm' },
  { id: 'D4', name: 'D4', shortLabel: 'D4', type: 'digital' },
  { id: 'D3', name: 'D3~ (PWM / INT1)', shortLabel: 'D3~', type: 'pwm' },
  { id: 'D2', name: 'D2 (INT0)', shortLabel: 'D2', type: 'digital' },
  { id: 'GND1', name: 'GND Right', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'RST1', name: 'RESET Right', shortLabel: 'RST', type: 'digital' },
  { id: 'D0', name: 'D0 (RX)', shortLabel: 'RX0', type: 'digital' },
  { id: 'D1', name: 'D1 (TX)', shortLabel: 'TX1', type: 'digital' },
];

const WIDTH = 148;
const HEIGHT = 288;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 16, 5.5, 40);

export const arduinoNanoPart: PartDefinition = {
  id: 'arduino-nano',
  name: 'Arduino Nano',
  category: 'brain',
  description: 'Breadboard-friendly ATmega328P 30-pin DIP-30 board with 8 analog inputs (A0–A7) and 5V logic.',
  pinoutNote:
    'Official Arduino Nano V3 30-pin DIP-30 header (15 left + 15 right). A6 & A7 are analog-input-only pins (cannot be used as digital I/O). Simplified behavioral model.',
  tags: ['arduino', 'nano', 'atmega328p', '5v', 'dip30', 'breadboard'],
  model3d: { kind: 'arduino-nano' },
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { d13High: true },
  propertySchema: [{ key: 'd13High', label: 'D13 LED HIGH (5V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Arduino Nano V3 (ATmega328P)',
    partNumber: 'A000005',
    valueLabel: '5V Logic / DIP-30',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 4.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: '5V',
      vcc33Pin: '3V3',
      gndPins: ['GND1', 'GND2'],
      activeGpioPin: 'D13',
      gpioActive: Boolean(instance.props.d13High),
      logicVoltage: 5,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '5V', '5V'),
  checkerRules: [
    ({ instance, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'Arduino Nano',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 5,
        inputOnlyPins: new Set(['A6', 'A7']),
        adcMaxVoltage: 5.0,
        maxPinCurrentMa: 40,
      }),
  ],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={WIDTH}
      height={HEIGHT}
      title="Arduino Nano"
      subtitle="ATmega328P • 5V"
      accent="#38bdf8"
      bodyFill="#182a3a"
      icLabel="328P"
      isRunning={isRunning}
    />
  ),
};
