import { PartDefinition } from '../types';
import {
  buildSimplifiedMcuElements,
  GrittyBoardBody,
  mcuLiveReading,
  runMcuLogicChecker,
} from '../helpers/stage8Helpers';
import { arduinoNanoPart } from './arduinoNano';

const WIDTH = arduinoNanoPart.width;
const HEIGHT = arduinoNanoPart.height;
const PINS = arduinoNanoPart.pins;

export const arduinoNanoEveryPart: PartDefinition = {
  id: 'arduino-nano-every',
  name: 'Arduino Nano Every',
  category: 'brain',
  description: 'ATmega4809 5V board with Nano 30-pin footprint, 48KB flash, and PWM on D3/D5/D6/D9/D10.',
  pinoutNote:
    'Official Arduino Nano Every 30-pin DIP-30 footprint (15 left + 15 right), pin-compatible with Arduino Nano V3 at 5V logic. Simplified behavioral model.',
  tags: ['arduino', 'nano every', 'atmega4809', '5v', 'dip30'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { d13High: true },
  propertySchema: [{ key: 'd13High', label: 'D13 LED HIGH (5V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Arduino Nano Every (ATmega4809)',
    partNumber: 'ABX00028',
    valueLabel: '5V Logic / 20MHz',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 14,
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
        boardName: 'Arduino Nano Every',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 5,
      }),
  ],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={WIDTH}
      height={HEIGHT}
      title="Nano Every"
      subtitle="ATmega4809 • 5V"
      accent="#2dd4bf"
      bodyFill="#152b3b"
      icLabel="4809"
      isRunning={isRunning}
    />
  ),
};
