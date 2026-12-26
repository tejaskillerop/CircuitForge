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
  { id: 'GND1', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
  { id: '0', name: '0 (RX1 / PWM)', type: 'pwm' },
  { id: '1', name: '1 (TX1 / PWM)', type: 'pwm' },
  { id: '2', name: '2 (PWM)', type: 'pwm' },
  { id: '3', name: '3 (PWM)', type: 'pwm' },
  { id: '4', name: '4 (PWM)', type: 'pwm' },
  { id: '5', name: '5 (PWM)', type: 'pwm' },
  { id: '6', name: '6 (PWM)', type: 'pwm' },
  { id: '7', name: '7 (RX2 / PWM)', type: 'pwm' },
  { id: '8', name: '8 (TX2 / PWM)', type: 'pwm' },
  { id: '9', name: '9 (PWM)', type: 'pwm' },
  { id: '10', name: '10 (CS / PWM)', type: 'pwm' },
  { id: '11', name: '11 (MOSI / PWM)', type: 'pwm' },
  { id: '12', name: '12 (MISO / PWM)', type: 'pwm' },
  { id: '3V3_L', name: '3.3V Output (250mA)', shortLabel: '3V3', type: 'power', maxV: 3.6 },
  { id: '24', name: '24 / A10 (PWM)', type: 'analog' },
  { id: '25', name: '25 / A11 (PWM)', type: 'analog' },
  { id: '26', name: '26 / A12', type: 'analog' },
  { id: '27', name: '27 / A13', type: 'analog' },
  { id: '28', name: '28 (RX7 / PWM)', type: 'pwm' },
  { id: '29', name: '29 (TX7 / PWM)', type: 'pwm' },
  { id: '30', name: '30 (CAN3 RX)', type: 'digital' },
  { id: '31', name: '31 (CAN3 TX)', type: 'digital' },
  { id: '32', name: '32', type: 'digital' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'VIN', name: 'VIN (3.6–5.5V)', type: 'power', maxV: 5.5 },
  { id: 'GND2', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
  { id: '3V3_R', name: '3.3V Output', shortLabel: '3V3', type: 'power', maxV: 3.6, optional: false },
  { id: '23', name: '23 / A9 (PWM)', type: 'analog' },
  { id: '22', name: '22 / A8 (PWM)', type: 'analog' },
  { id: '21', name: '21 / A7 (RX5)', type: 'analog' },
  { id: '20', name: '20 / A6 (TX5)', type: 'analog' },
  { id: '19', name: '19 / A5 (SCL0)', type: 'analog' },
  { id: '18', name: '18 / A4 (SDA0)', type: 'analog' },
  { id: '17', name: '17 / A3 (TX4)', type: 'analog' },
  { id: '16', name: '16 / A2 (RX4)', type: 'analog' },
  { id: '15', name: '15 / A1 (PWM)', type: 'analog' },
  { id: '14', name: '14 / A0 (TX3)', type: 'analog' },
  { id: '13', name: '13 (LED / SCK)', type: 'pwm' },
  { id: 'GND3', name: 'GND', shortLabel: 'GND', type: 'ground', optional: true },
  { id: '41', name: '41 / A17', type: 'analog' },
  { id: '40', name: '40 / A16', type: 'analog' },
  { id: '39', name: '39 / A15', type: 'analog' },
  { id: '38', name: '38 / A14', type: 'analog' },
  { id: '37', name: '37 (PWM)', type: 'pwm' },
  { id: '36', name: '36 (PWM)', type: 'pwm' },
  { id: '35', name: '35 (TX8)', type: 'digital' },
  { id: '34', name: '34 (RX8)', type: 'digital' },
  { id: '33', name: '33 (PWM)', type: 'pwm' },
];

const W = 152;
const H = 376;
const PINS = buildDualRowPins(LEFT, RIGHT, W, 20, 14.5, 3.3, 10);

export const teensy41Part: PartDefinition<{ pin13High: boolean }> = {
  id: 'teensy-41',
  name: 'PJRC Teensy 4.1',
  category: 'brain',
  subcategory: 'RP2040, ARM & STM32',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.pjrc.com/store/teensy41.html',
  description: '48-pin NXP i.MX RT1062 Cortex-M7 (600 MHz, 8MB Flash, microSD & Ethernet). Strictly 3.3V I/O.',
  pinoutNote: 'Datasheet Ref: PJRC Teensy 4.1 (48 edge pins). STRICTLY 3.3V — NONE of its pins are 5V tolerant. Simplified MNA model.',
  tags: ['teensy 4.1', 'pjrc', 'cortex-m7', '600mhz', 'arm', '3.3v'],
  width: W,
  height: H,
  defaultProps: { pin13High: true },
  propertySchema: [{ key: 'pin13High', label: 'Pin 13 LED Drive HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'PJRC Teensy 4.1 Development Board',
    partNumber: 'TEENSY41',
    valueLabel: '3.3V ONLY / 600MHz',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 31.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, isRunning }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: 'VIN',
      vcc33Pin: '3V3_R',
      gndPins: ['GND1', 'GND2', 'GND3'],
      activeGpioPin: '13',
      gpioActive: isRunning && Boolean(instance.props.pin13High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V3_R', 'Teensy 4.1'),
  checkerRules: [({ instance, connectedPins, runtime }) =>
    runMcuLogicChecker({
      boardName: 'Teensy 4.1',
      instanceId: instance.instanceId,
      pins: PINS,
      connectedPins,
      runtime,
      logicVoltage: 3.3,
      maxPinCurrentMa: 10,
    })],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={W}
      height={H}
      title="TEENSY 4.1"
      subtitle="M7 600MHz • 3.3V"
      accent="#22c55e"
      bodyFill="#14532d"
      icLabel="IMXRT1062"
      isRunning={isRunning}
    />
  ),
};
