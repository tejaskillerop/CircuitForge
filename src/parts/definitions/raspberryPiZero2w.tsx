import { PartDefinition } from '../types';
import {
  buildSimplifiedMcuElements,
  GrittyBoardBody,
  mcuLiveReading,
  runMcuLogicChecker,
} from '../helpers/stage8Helpers';
import { raspberryPi4Part } from './raspberryPi4';

const WIDTH = 180;
const HEIGHT = 368;
const PINS = raspberryPi4Part.pins.map((p) => ({
  ...p,
  x: p.side === 'right' ? WIDTH : 0,
}));

export const raspberryPiZero2wPart: PartDefinition = {
  id: 'raspberry-pi-zero-2w',
  name: 'Raspberry Pi Zero 2 W',
  category: 'brain',
  description: 'Compact 40-pin BCM2710A1 wireless SBC with true Broadcom GPIO numbering and 3.3V logic.',
  pinoutNote:
    'Raspberry Pi Zero 2 W shares the standard 40-pin J8 Raspberry Pi GPIO pinout (pins 1–40). Strictly 3.3V logic (NOT 5V tolerant, max ~16 mA/pin). Simplified model: Linux/Wi-Fi not emulated.',
  tags: ['raspberry', 'pi zero', 'zero 2w', 'wifi', '3.3v', 'gpio', '40-pin'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { gpio18High: true },
  propertySchema: [{ key: 'gpio18High', label: 'GPIO18 (Pin 12) HIGH 3.3V', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Raspberry Pi Zero 2 W (40-pin Header)',
    partNumber: 'RPI-ZERO-2W',
    valueLabel: '3.3V GPIO / 5V Micro-USB',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 15,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: 'P2_5V',
      vcc33Pin: 'P1_3V3',
      gndPins: ['P6_GND', 'P9_GND', 'P14_GND', 'P20_GND', 'P25_GND', 'P30_GND', 'P34_GND', 'P39_GND'],
      activeGpioPin: 'P12_GPIO18',
      gpioActive: Boolean(instance.props.gpio18High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, 'P1_3V3', '3V3'),
  checkerRules: [
    ({ instance, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'Pi Zero 2 W',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 3.3,
        maxPinCurrentMa: 16,
      }),
  ],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={WIDTH}
      height={HEIGHT}
      title="Pi Zero 2 W"
      subtitle="RP3A0-AU • 3.3V"
      accent="#4ade80"
      bodyFill="#1b2a24"
      icLabel="RP3A0"
      isRunning={isRunning}
    />
  ),
};
