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
  { id: 'TXO', name: 'TXO (D1)', shortLabel: 'TXO', type: 'digital' },
  { id: 'RXI', name: 'RXI (D0)', shortLabel: 'RXI', type: 'digital' },
  { id: 'RST1', name: 'RESET Left', shortLabel: 'RST', type: 'digital' },
  { id: 'GND1', name: 'GND Left', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'D2', name: 'D2', shortLabel: 'D2', type: 'digital' },
  { id: 'D3', name: 'D3~ (PWM)', shortLabel: 'D3~', type: 'pwm' },
  { id: 'D4', name: 'D4', shortLabel: 'D4', type: 'digital' },
  { id: 'D5', name: 'D5~ (PWM)', shortLabel: 'D5~', type: 'pwm' },
  { id: 'D6', name: 'D6~ (PWM)', shortLabel: 'D6~', type: 'pwm' },
  { id: 'D7', name: 'D7', shortLabel: 'D7', type: 'digital' },
  { id: 'D8', name: 'D8', shortLabel: 'D8', type: 'digital' },
  { id: 'D9', name: 'D9~ (PWM)', shortLabel: 'D9~', type: 'pwm' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'RAW', name: 'RAW (Unregulated 5V–12V)', shortLabel: 'RAW', type: 'power', maxV: 12 },
  { id: 'GND2', name: 'GND Right', shortLabel: 'GND', type: 'ground' },
  { id: 'RST2', name: 'RESET Right', shortLabel: 'RST', type: 'digital' },
  { id: 'VCC', name: 'VCC (Regulated 3.3V/5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5 },
  { id: 'A3', name: 'A3', shortLabel: 'A3', type: 'analog' },
  { id: 'A2', name: 'A2', shortLabel: 'A2', type: 'analog' },
  { id: 'A1', name: 'A1', shortLabel: 'A1', type: 'analog' },
  { id: 'A0', name: 'A0', shortLabel: 'A0', type: 'analog' },
  { id: 'D13', name: 'D13 (SCK / LED)', shortLabel: 'D13', type: 'digital' },
  { id: 'D12', name: 'D12 (MISO)', shortLabel: 'D12', type: 'digital' },
  { id: 'D11', name: 'D11~ (MOSI / PWM)', shortLabel: 'D11~', type: 'pwm' },
  { id: 'D10', name: 'D10~ (SS / PWM)', shortLabel: 'D10~', type: 'pwm' },
];

const WIDTH = 140;
const HEIGHT = 242;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 16, 5.5, 40);

export const arduinoProMiniPart: PartDefinition<{ variant: string; d13High: boolean }> = {
  id: 'arduino-pro-mini',
  name: 'Arduino Pro Mini',
  category: 'brain',
  description: 'Ultra-compact 24-pin ATmega328P board (selectable 3.3V/8MHz or 5V/16MHz variant, no USB).',
  pinoutNote:
    'Arduino Pro Mini 24-pin edge headers (12 left + 12 right). Note: A4/A5 (I2C) and A6/A7 are interior pads on physical boards, omitted from the 24 outer edge pins. Simplified behavioral model.',
  tags: ['arduino', 'pro mini', '3.3v', '5v', 'atmega328p', 'compact'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { variant: '5V', d13High: true },
  propertySchema: [
    {
      key: 'variant',
      label: 'Board Logic Variant',
      type: 'select',
      options: [
        { label: '5V / 16 MHz', value: '5V' },
        { label: '3.3V / 8 MHz', value: '3.3V' },
      ],
    },
    { key: 'd13High', label: 'D13 LED HIGH', type: 'boolean' },
  ],
  pins: PINS,
  bomSpec: (props) => ({
    partName: `Arduino Pro Mini (${String(props.variant ?? '5V')})`,
    partNumber: props.variant === '3.3V' ? 'DEV-11114' : 'DEV-11113',
    valueLabel: String(props.variant ?? '5V'),
    category: 'Microcontrollers & Boards',
    approxCostUsd: 3.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const logicV = instance.props.variant === '3.3V' ? 3.3 : 5;
    return buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: logicV === 5 ? 'VCC' : undefined,
      vcc33Pin: logicV === 3.3 ? 'VCC' : undefined,
      gndPins: ['GND1', 'GND2'],
      activeGpioPin: 'D13',
      gpioActive: Boolean(instance.props.d13High),
      logicVoltage: logicV,
    });
  },
  getLiveReading: (runtime, props) =>
    mcuLiveReading(runtime, 'VCC', props.variant === '3.3V' ? '3V3' : '5V'),
  checkerRules: [
    ({ instance, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'Arduino Pro Mini',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: instance.props.variant === '3.3V' ? 3.3 : 5,
      }),
  ],
  renderSvg: ({ instance, isRunning }) => (
    <GrittyBoardBody
      width={WIDTH}
      height={HEIGHT}
      title="Pro Mini"
      subtitle={`328P • ${String(instance.props.variant ?? '5V')}`}
      accent="#fb923c"
      bodyFill="#172a3b"
      icLabel="328P"
      hasUsb={false}
      isRunning={isRunning}
    />
  ),
};
