import { PartDefinition, PinDefinition } from '../types';
import {
  buildSimplifiedMcuElements,
  GrittyBoardBody,
  mcuLiveReading,
  runMcuLogicChecker,
  SimplePinSpec,
} from '../helpers/stage8Helpers';

const LEFT_PINS: SimplePinSpec[] = [
  { id: 'IOREF', name: 'IOREF (5V)', shortLabel: 'IOREF', type: 'power', maxV: 5.5 },
  { id: 'RESET', name: 'RESET', shortLabel: 'RST', type: 'digital' },
  { id: '3V3', name: '3.3V Out', shortLabel: '3V3', type: 'power', maxV: 3.6, maxMa: 50 },
  { id: '5V_P', name: '5V Regulated', shortLabel: '5V', type: 'power', maxV: 5.5, maxMa: 800 },
  { id: 'GND_P1', name: 'Power GND 1', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'GND_P2', name: 'Power GND 2', shortLabel: 'GND', type: 'ground' },
  { id: 'VIN', name: 'VIN (7V–12V)', shortLabel: 'VIN', type: 'power', maxV: 12 },
  ...Array.from({ length: 16 }, (_, i) => ({
    id: `A${i}`,
    name: `Analog In A${i}`,
    shortLabel: `A${i}`,
    type: 'analog' as const,
  })),
  { id: '5V_E1', name: 'End Header 5V (Pin 1)', shortLabel: '5V', type: 'power', maxV: 5.5 },
  ...Array.from({ length: 16 }, (_, i) => ({
    id: `D${22 + i * 2}`,
    name: `Digital D${22 + i * 2}`,
    shortLabel: `D${22 + i * 2}`,
    type: 'digital' as const,
  })),
  { id: 'GND_E1', name: 'End Header GND 1', shortLabel: 'GND', type: 'ground' },
];

const RIGHT_PINS: SimplePinSpec[] = [
  { id: 'SCL', name: 'SCL (D21)', shortLabel: 'SCL', type: 'digital' },
  { id: 'SDA', name: 'SDA (D20)', shortLabel: 'SDA', type: 'digital' },
  { id: 'AREF', name: 'AREF', shortLabel: 'AREF', type: 'analog' },
  { id: 'GND_D', name: 'Digital GND', shortLabel: 'GND', type: 'ground' },
  ...[13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2].map((n) => ({
    id: `D${n}`,
    name: `Digital D${n}~ (PWM)`,
    shortLabel: `D${n}~`,
    type: 'pwm' as const,
  })),
  { id: 'D1', name: 'D1 (TX0)', shortLabel: 'TX0', type: 'digital' },
  { id: 'D0', name: 'D0 (RX0)', shortLabel: 'RX0', type: 'digital' },
  ...Array.from({ length: 8 }, (_, i) => ({
    id: `D${14 + i}`,
    name: `Comm D${14 + i}`,
    shortLabel: `D${14 + i}`,
    type: 'digital' as const,
  })),
  { id: '5V_E2', name: 'End Header 5V (Pin 2)', shortLabel: '5V', type: 'power', maxV: 5.5 },
  ...Array.from({ length: 16 }, (_, i) => ({
    id: `D${23 + i * 2}`,
    name: `Digital D${23 + i * 2}`,
    shortLabel: `D${23 + i * 2}`,
    type: 'digital' as const,
  })),
  { id: 'GND_E2', name: 'End Header GND 2', shortLabel: 'GND', type: 'ground' },
];

// Explicit extra pins to match 85 pins total (41 left + 44 right = 85 headers)
const WIDTH = 200;
const HEIGHT = 690;

const PINS: PinDefinition[] = [
  ...LEFT_PINS.map((p, i) => ({
    id: p.id,
    name: p.name,
    shortLabel: p.shortLabel ?? p.id,
    x: 0,
    y: 44 + i * 14,
    side: 'left' as const,
    electricalType: p.type,
    maxVoltage: p.maxV ?? 5.5,
    maxCurrentMa: p.maxMa ?? 40,
    optional: p.optional ?? true,
  })),
  ...RIGHT_PINS.map((p, i) => ({
    id: p.id,
    name: p.name,
    shortLabel: p.shortLabel ?? p.id,
    x: WIDTH,
    y: 44 + i * 14,
    side: 'right' as const,
    electricalType: p.type,
    maxVoltage: p.maxV ?? 5.5,
    maxCurrentMa: p.maxMa ?? 40,
    optional: p.optional ?? true,
  })),
];

export const arduinoMegaPart: PartDefinition = {
  id: 'arduino-mega',
  name: 'Arduino Mega 2560',
  category: 'brain',
  description: 'ATmega2560 5V board with 54 digital I/O, 16 analog inputs (A0–A15), and 4 hardware UARTs.',
  pinoutNote:
    'Arduino Mega 2560 Rev3 85-pin header set (7 Power + 16 Analog A0–A15 + 18 Digital D0–D13/AREF/GND/SDA/SCL + 8 Comm D14–D21 + 36 Dual-row D22–D53/5V/GND). ICSP excluded. Simplified behavioral model.',
  tags: ['arduino', 'mega', '2560', 'atmega2560', '5v', 'robotics'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { d13High: true },
  propertySchema: [{ key: 'd13High', label: 'D13 LED HIGH (5V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Arduino Mega 2560 Rev3 (ATmega2560)',
    partNumber: 'A000067',
    valueLabel: '5V Logic / 54 DIO / 16 ADC',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 38,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: '5V_P',
      vcc33Pin: '3V3',
      gndPins: ['GND_P1', 'GND_P2', 'GND_D', 'GND_E1', 'GND_E2'],
      activeGpioPin: 'D13',
      gpioActive: Boolean(instance.props.d13High),
      logicVoltage: 5,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '5V_P', '5V'),
  checkerRules: [
    ({ instance, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'Arduino Mega 2560',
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
      title="Mega 2560"
      subtitle="ATmega2560 • 85P"
      accent="#38bdf8"
      bodyFill="#172c3a"
      icLabel="2560"
      isRunning={isRunning}
    />
  ),
};
