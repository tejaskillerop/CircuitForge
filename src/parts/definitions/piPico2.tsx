import { PartDefinition } from '../types';
import {
  buildDualRowPins,
  buildSimplifiedMcuElements,
  mcuLiveReading,
  runMcuLogicChecker,
  SimplePinSpec,
} from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: Raspberry Pi Pico 2 (RP2350 Dual Cortex-M33 / Hazard3)
 * Exact 40-pin DIP pinout: Left 1..20 (GP0..GP15), Right 40..21 (VBUS..GP16).
 */
const LEFT: SimplePinSpec[] = [
  { id: 'GP0', name: 'Pin 1: GP0 (UART0 TX / I2C0 SDA)', shortLabel: 'GP0', type: 'pwm', maxV: 5.5 },
  { id: 'GP1', name: 'Pin 2: GP1 (UART0 RX / I2C0 SCL)', shortLabel: 'GP1', type: 'pwm', maxV: 5.5 },
  { id: 'GND', name: 'Pin 3: GND', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'GP2', name: 'Pin 4: GP2 (SPI0 SCK / PWM)', shortLabel: 'GP2', type: 'pwm', maxV: 5.5 },
  { id: 'GP3', name: 'Pin 5: GP3 (SPI0 TX / PWM)', shortLabel: 'GP3', type: 'pwm', maxV: 5.5 },
  { id: 'GP4', name: 'Pin 6: GP4 (I2C0 SDA)', shortLabel: 'GP4', type: 'pwm', maxV: 5.5 },
  { id: 'GP5', name: 'Pin 7: GP5 (I2C0 SCL)', shortLabel: 'GP5', type: 'pwm', maxV: 5.5 },
  { id: 'GND2', name: 'Pin 8: GND', shortLabel: 'GND', type: 'ground' },
  { id: 'GP6', name: 'Pin 9: GP6 (I2C1 SDA)', shortLabel: 'GP6', type: 'pwm', maxV: 5.5 },
  { id: 'GP7', name: 'Pin 10: GP7 (I2C1 SCL)', shortLabel: 'GP7', type: 'pwm', maxV: 5.5 },
  { id: 'GP8', name: 'Pin 11: GP8 (UART1 TX)', shortLabel: 'GP8', type: 'pwm', maxV: 5.5 },
  { id: 'GP9', name: 'Pin 12: GP9 (UART1 RX)', shortLabel: 'GP9', type: 'pwm', maxV: 5.5 },
  { id: 'GND3', name: 'Pin 13: GND', shortLabel: 'GND', type: 'ground' },
  { id: 'GP10', name: 'Pin 14: GP10 (SPI1 SCK)', shortLabel: 'GP10', type: 'pwm', maxV: 5.5 },
  { id: 'GP11', name: 'Pin 15: GP11 (SPI1 TX)', shortLabel: 'GP11', type: 'pwm', maxV: 5.5 },
  { id: 'GP12', name: 'Pin 16: GP12 (SPI1 RX)', shortLabel: 'GP12', type: 'pwm', maxV: 5.5 },
  { id: 'GP13', name: 'Pin 17: GP13 (SPI1 CSn)', shortLabel: 'GP13', type: 'pwm', maxV: 5.5 },
  { id: 'GND4', name: 'Pin 18: GND', shortLabel: 'GND', type: 'ground' },
  { id: 'GP14', name: 'Pin 19: GP14 (I2C1 SDA)', shortLabel: 'GP14', type: 'pwm', maxV: 5.5 },
  { id: 'GP15', name: 'Pin 20: GP15 (I2C1 SCL)', shortLabel: 'GP15', type: 'pwm', maxV: 5.5 },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'VBUS', name: 'Pin 40: VBUS (+5V USB)', shortLabel: 'VBUS', type: 'power', maxV: 5.5, maxMa: 500 },
  { id: 'VSYS', name: 'Pin 39: VSYS (1.8V–5.5V In)', shortLabel: 'VSYS', type: 'power', maxV: 5.5, maxMa: 800 },
  { id: 'GND5', name: 'Pin 38: GND', shortLabel: 'GND', type: 'ground' },
  { id: '3V3_EN', name: 'Pin 37: 3V3_EN (SMPS Enable)', shortLabel: '3V3EN', type: 'digital', maxV: 5.5 },
  { id: '3V3', name: 'Pin 36: 3V3 (300mA Out)', shortLabel: '3V3', type: 'power', maxV: 3.6, maxMa: 300 },
  { id: 'ADC_VREF', name: 'Pin 35: ADC_VREF', shortLabel: 'VREF', type: 'analog', maxV: 3.6 },
  { id: 'GP28', name: 'Pin 34: GP28 (ADC2 / 3.3V Max)', shortLabel: 'GP28', type: 'analog', maxV: 3.6 },
  { id: 'AGND', name: 'Pin 33: AGND (Analog Ground)', shortLabel: 'AGND', type: 'ground' },
  { id: 'GP27', name: 'Pin 32: GP27 (ADC1 / 3.3V Max)', shortLabel: 'GP27', type: 'analog', maxV: 3.6 },
  { id: 'GP26', name: 'Pin 31: GP26 (ADC0 / 3.3V Max)', shortLabel: 'GP26', type: 'analog', maxV: 3.6 },
  { id: 'RUN', name: 'Pin 30: RUN (Chip Reset)', shortLabel: 'RUN', type: 'digital', maxV: 3.6 },
  { id: 'GP22', name: 'Pin 29: GP22', shortLabel: 'GP22', type: 'pwm', maxV: 5.5 },
  { id: 'GND6', name: 'Pin 28: GND', shortLabel: 'GND', type: 'ground' },
  { id: 'GP21', name: 'Pin 27: GP21 (I2C0 SCL)', shortLabel: 'GP21', type: 'pwm', maxV: 5.5 },
  { id: 'GP20', name: 'Pin 26: GP20 (I2C0 SDA)', shortLabel: 'GP20', type: 'pwm', maxV: 5.5 },
  { id: 'GP19', name: 'Pin 25: GP19 (SPI0 TX)', shortLabel: 'GP19', type: 'pwm', maxV: 5.5 },
  { id: 'GP18', name: 'Pin 24: GP18 (SPI0 SCK)', shortLabel: 'GP18', type: 'pwm', maxV: 5.5 },
  { id: 'GND7', name: 'Pin 23: GND', shortLabel: 'GND', type: 'ground' },
  { id: 'GP17', name: 'Pin 22: GP17 (SPI0 CSn)', shortLabel: 'GP17', type: 'pwm', maxV: 5.5 },
  { id: 'GP16', name: 'Pin 21: GP16 (SPI0 RX)', shortLabel: 'GP16', type: 'pwm', maxV: 5.5 },
];

const WIDTH = 128;
const HEIGHT = 344;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 28, 16, 3.6, 16);

export const piPico2Part: PartDefinition = {
  id: 'pi-pico-2',
  name: 'Raspberry Pi Pico 2',
  category: 'brain',
  description: 'RP2350 dual Cortex-M33/Hazard3 40-pin DIP board with 3.3V logic, 3× ADC (0–3.3V), and USB micro.',
  pinoutNote:
    'Datasheet Ref: Raspberry Pi Pico 2 (RP2350) 40-pin DIP (pins 1–20 left, 40–21 right). ADC pins GP26–GP28 are strictly 3.3V max (digital IOs 5V tolerant when powered). Simplified model.',
  tags: ['raspberry pi', 'pico 2', 'rp2350', 'microcontroller', '3.3v'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { gp2High: true },
  propertySchema: [{ key: 'gp2High', label: 'GP2 HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Raspberry Pi Pico 2 (RP2350)',
    partNumber: 'SC1631',
    valueLabel: 'RP2350 • 3.3V • 40-Pin',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 5.0,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: 'VBUS',
      vcc33Pin: '3V3',
      gndPins: ['GND', 'GND2', 'GND3', 'GND4', 'GND5', 'GND6', 'GND7', 'AGND'],
      activeGpioPin: 'GP2',
      gpioActive: Boolean(instance.props.gp2High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V3', '3V3'),
  checkerRules: [
    ({ instance, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'Raspberry Pi Pico 2',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 3.3,
        maxPinCurrentMa: 16,
      }),
  ],
  renderSvg: ({ isRunning }) => (
    <g>
      <rect x={6} y={6} width={WIDTH - 12} height={HEIGHT - 12} rx={5} fill="#14532d" stroke="#0b0e14" strokeWidth={2.4} />
      {/* Micro-USB Top Receptacle */}
      <rect x={WIDTH / 2 - 15} y={1} width={30} height={13} rx={2} fill="#94a3b8" stroke="#0b0e14" strokeWidth={1.6} />
      {/* BOOTSEL White Button */}
      <rect x={WIDTH / 2 - 10} y={44} width={20} height={14} rx={2} fill="#f8fafc" stroke="#0b0e14" strokeWidth={1.5} />
      <text x={WIDTH / 2} y={53} textAnchor="middle" fill="#0f172a" fontSize={4.8} fontWeight={800}>BOOT</text>
      {/* Square RP2350 QFN Die */}
      <rect x={WIDTH / 2 - 22} y={136} width={44} height={44} rx={3} fill="#181b20" stroke="#0b0e14" strokeWidth={2} />
      <text x={WIDTH / 2} y={156} textAnchor="middle" fill="#f8fafc" fontSize={8} fontWeight={800} fontFamily="JetBrains Mono, monospace">RP2350</text>
      <text x={WIDTH / 2} y={168} textAnchor="middle" fill="#4ade80" fontSize={5.8} fontWeight={700} fontFamily="JetBrains Mono, monospace">PICO 2</text>
      <circle cx={WIDTH / 2 - 14} cy={24} r={3} fill={isRunning ? '#22c55e' : '#334155'} stroke="#0b0e14" strokeWidth={1} />
    </g>
  ),
};
