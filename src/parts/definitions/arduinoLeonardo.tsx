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
  { id: 'IOREF', name: 'IOREF (5V Ref)', shortLabel: 'IOREF', type: 'power', maxV: 5.5 },
  { id: 'RESET', name: 'RESET (Active LOW)', shortLabel: 'RST', type: 'digital' },
  { id: '3V3', name: '3.3V Out', shortLabel: '3V3', type: 'power', maxV: 3.6, maxMa: 50 },
  { id: '5V', name: '5V Regulated', shortLabel: '5V', type: 'power', maxV: 5.5, maxMa: 500 },
  { id: 'GND_P1', name: 'Power GND 1', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'GND_P2', name: 'Power GND 2', shortLabel: 'GND', type: 'ground' },
  { id: 'VIN', name: 'VIN (7V–12V)', shortLabel: 'VIN', type: 'power', maxV: 12 },
  { id: 'A0', name: 'A0', shortLabel: 'A0', type: 'analog' },
  { id: 'A1', name: 'A1', shortLabel: 'A1', type: 'analog' },
  { id: 'A2', name: 'A2', shortLabel: 'A2', type: 'analog' },
  { id: 'A3', name: 'A3', shortLabel: 'A3', type: 'analog' },
  { id: 'A4', name: 'A4', shortLabel: 'A4', type: 'analog' },
  { id: 'A5', name: 'A5', shortLabel: 'A5', type: 'analog' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'SCL', name: 'SCL (D3)', shortLabel: 'SCL', type: 'digital' },
  { id: 'SDA', name: 'SDA (D2)', shortLabel: 'SDA', type: 'digital' },
  { id: 'AREF', name: 'AREF', shortLabel: 'AREF', type: 'analog' },
  { id: 'GND_D', name: 'Digital GND', shortLabel: 'GND', type: 'ground' },
  { id: 'D13', name: 'D13~ (PWM / LED)', shortLabel: 'D13~', type: 'pwm' },
  { id: 'D12', name: 'D12', shortLabel: 'D12', type: 'digital' },
  { id: 'D11', name: 'D11~ (PWM)', shortLabel: 'D11~', type: 'pwm' },
  { id: 'D10', name: 'D10~ (PWM)', shortLabel: 'D10~', type: 'pwm' },
  { id: 'D9', name: 'D9~ (PWM)', shortLabel: 'D9~', type: 'pwm' },
  { id: 'D8', name: 'D8', shortLabel: 'D8', type: 'digital' },
  { id: 'D7', name: 'D7', shortLabel: 'D7', type: 'digital' },
  { id: 'D6', name: 'D6~ (PWM)', shortLabel: 'D6~', type: 'pwm' },
  { id: 'D5', name: 'D5~ (PWM)', shortLabel: 'D5~', type: 'pwm' },
  { id: 'D4', name: 'D4', shortLabel: 'D4', type: 'digital' },
  { id: 'D3', name: 'D3~ (PWM / SCL)', shortLabel: 'D3~', type: 'pwm' },
  { id: 'D2', name: 'D2 (SDA)', shortLabel: 'D2', type: 'digital' },
  { id: 'D1', name: 'D1 (TX1)', shortLabel: 'TX1', type: 'digital' },
  { id: 'D0', name: 'D0 (RX1)', shortLabel: 'RX0', type: 'digital' },
];

const WIDTH = 176;
const HEIGHT = 336;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 16, 5.5, 40);

export const arduinoLeonardoPart: PartDefinition = {
  id: 'arduino-leonardo',
  name: 'Arduino Leonardo',
  category: 'brain',
  description: 'ATmega32U4 5V board with native USB HID (keyboard/mouse) and 31-pin R3 headers.',
  pinoutNote:
    'Official Arduino Leonardo R3 main headers (13 Power/Analog + 18 Digital/I2C = 31 pins; ICSP 6-pin excluded). D2=SDA, D3=SCL; D3/5/6/9/10/11/13 support PWM. Simplified behavioral model.',
  tags: ['arduino', 'leonardo', 'atmega32u4', 'usb-hid', '5v'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { d13High: true },
  propertySchema: [{ key: 'd13High', label: 'D13 LED HIGH (5V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Arduino Leonardo (ATmega32U4)',
    partNumber: 'A000057',
    valueLabel: '5V Logic / Native USB',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 21,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: '5V',
      vcc33Pin: '3V3',
      gndPins: ['GND_P1', 'GND_P2', 'GND_D'],
      activeGpioPin: 'D13',
      gpioActive: Boolean(instance.props.d13High),
      logicVoltage: 5,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '5V', '5V'),
  checkerRules: [
    ({ instance, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'Arduino Leonardo',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 5,
        adcMaxVoltage: 5.0,
        maxPinCurrentMa: 40,
      }),
  ],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={WIDTH}
      height={HEIGHT}
      title="Arduino Leonardo"
      subtitle="ATmega32U4 • 5V"
      accent="#2dd4bf"
      bodyFill="#162e35"
      icLabel="32U4"
      isRunning={isRunning}
    />
  ),
};
