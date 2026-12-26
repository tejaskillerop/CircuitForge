import { PartDefinition } from '../types';
import {
  buildDualRowPins,
  buildSimplifiedMcuElements,
  GrittyBoardBody,
  mcuLiveReading,
  runMcuLogicChecker,
  SimplePinSpec,
} from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: Raspberry Pi 5 Model B 40-Pin J8 GPIO Header (BCM2712 + RP1 Southbridge)
 */
const LEFT_ODD: SimplePinSpec[] = [
  { id: 'P1_3V3', name: 'Pin 1: 3V3 Power', shortLabel: '3V3', type: 'power', maxV: 3.6, maxMa: 50 },
  { id: 'P3_GPIO2', name: 'Pin 3: GPIO2 (SDA1)', shortLabel: 'GP2', type: 'digital' },
  { id: 'P5_GPIO3', name: 'Pin 5: GPIO3 (SCL1)', shortLabel: 'GP3', type: 'digital' },
  { id: 'P7_GPIO4', name: 'Pin 7: GPIO4 (GPCLK0)', shortLabel: 'GP4', type: 'digital' },
  { id: 'P9_GND', name: 'Pin 9: Ground', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'P11_GPIO17', name: 'Pin 11: GPIO17', shortLabel: 'GP17', type: 'digital' },
  { id: 'P13_GPIO27', name: 'Pin 13: GPIO27', shortLabel: 'GP27', type: 'digital' },
  { id: 'P15_GPIO22', name: 'Pin 15: GPIO22', shortLabel: 'GP22', type: 'digital' },
  { id: 'P17_3V3', name: 'Pin 17: 3V3 Power', shortLabel: '3V3', type: 'power', maxV: 3.6 },
  { id: 'P19_GPIO10', name: 'Pin 19: GPIO10 (MOSI)', shortLabel: 'GP10', type: 'digital' },
  { id: 'P21_GPIO9', name: 'Pin 21: GPIO9 (MISO)', shortLabel: 'GP9', type: 'digital' },
  { id: 'P23_GPIO11', name: 'Pin 23: GPIO11 (SCLK)', shortLabel: 'GP11', type: 'digital' },
  { id: 'P25_GND', name: 'Pin 25: Ground', shortLabel: 'GND', type: 'ground' },
  { id: 'P27_GPIO0', name: 'Pin 27: GPIO0 (ID_SD)', shortLabel: 'ID_SD', type: 'digital' },
  { id: 'P29_GPIO5', name: 'Pin 29: GPIO5', shortLabel: 'GP5', type: 'digital' },
  { id: 'P31_GPIO6', name: 'Pin 31: GPIO6', shortLabel: 'GP6', type: 'digital' },
  { id: 'P33_GPIO13', name: 'Pin 33: GPIO13 (PWM1)', shortLabel: 'GP13', type: 'pwm' },
  { id: 'P35_GPIO19', name: 'Pin 35: GPIO19', shortLabel: 'GP19', type: 'digital' },
  { id: 'P37_GPIO26', name: 'Pin 37: GPIO26', shortLabel: 'GP26', type: 'digital' },
  { id: 'P39_GND', name: 'Pin 39: Ground', shortLabel: 'GND', type: 'ground' },
];

const RIGHT_EVEN: SimplePinSpec[] = [
  { id: 'P2_5V', name: 'Pin 2: 5V Power', shortLabel: '5V', type: 'power', maxV: 5.25, maxMa: 2500 },
  { id: 'P4_5V', name: 'Pin 4: 5V Power', shortLabel: '5V', type: 'power', maxV: 5.25, maxMa: 2500 },
  { id: 'P6_GND', name: 'Pin 6: Ground', shortLabel: 'GND', type: 'ground' },
  { id: 'P8_GPIO14', name: 'Pin 8: GPIO14 (TXD0)', shortLabel: 'GP14', type: 'digital' },
  { id: 'P10_GPIO15', name: 'Pin 10: GPIO15 (RXD0)', shortLabel: 'GP15', type: 'digital' },
  { id: 'P12_GPIO18', name: 'Pin 12: GPIO18 (PWM0)', shortLabel: 'GP18', type: 'pwm' },
  { id: 'P14_GND', name: 'Pin 14: Ground', shortLabel: 'GND', type: 'ground' },
  { id: 'P16_GPIO23', name: 'Pin 16: GPIO23', shortLabel: 'GP23', type: 'digital' },
  { id: 'P18_GPIO24', name: 'Pin 18: GPIO24', shortLabel: 'GP24', type: 'digital' },
  { id: 'P20_GND', name: 'Pin 20: Ground', shortLabel: 'GND', type: 'ground' },
  { id: 'P22_GPIO25', name: 'Pin 22: GPIO25', shortLabel: 'GP25', type: 'digital' },
  { id: 'P24_GPIO8', name: 'Pin 24: GPIO8 (CE0)', shortLabel: 'GP8', type: 'digital' },
  { id: 'P26_GPIO7', name: 'Pin 26: GPIO7 (CE1)', shortLabel: 'GP7', type: 'digital' },
  { id: 'P28_GPIO1', name: 'Pin 28: GPIO1 (ID_SC)', shortLabel: 'ID_SC', type: 'digital' },
  { id: 'P30_GND', name: 'Pin 30: Ground', shortLabel: 'GND', type: 'ground' },
  { id: 'P32_GPIO12', name: 'Pin 32: GPIO12 (PWM0)', shortLabel: 'GP12', type: 'pwm' },
  { id: 'P34_GND', name: 'Pin 34: Ground', shortLabel: 'GND', type: 'ground' },
  { id: 'P36_GPIO16', name: 'Pin 36: GPIO16', shortLabel: 'GP16', type: 'digital' },
  { id: 'P38_GPIO20', name: 'Pin 38: GPIO20', shortLabel: 'GP20', type: 'digital' },
  { id: 'P40_GPIO21', name: 'Pin 40: GPIO21', shortLabel: 'GP21', type: 'digital' },
];

const WIDTH = 186;
const HEIGHT = 368;
const PINS = buildDualRowPins(LEFT_ODD, RIGHT_EVEN, WIDTH, 44, 16, 3.6, 16);

export const raspberryPi5Part: PartDefinition = {
  id: 'raspberry-pi-5',
  name: 'Raspberry Pi 5',
  category: 'brain',
  description: '40-pin RP1/BCM2712 SBC header with 3.3V GPIO, reversed Pi 5 USB/Ethernet edge, and PCIe connector.',
  pinoutNote:
    'Datasheet Ref: Raspberry Pi 5 J8 40-pin GPIO header (3.3V logic max 16 mA/pin, NO internal ADC). Simplified SBC model simulates 5V/3V3 rails and GPIO18.',
  tags: ['raspberry', 'pi 5', 'rpi5', 'rp1', 'sbc', '40-pin', '3.3v'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { gpio18High: true },
  propertySchema: [{ key: 'gpio18High', label: 'GPIO18 (Pin 12) HIGH 3.3V', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Raspberry Pi 5 Model B (40-Pin)',
    partNumber: 'RPI5-4GB',
    valueLabel: '3.3V GPIO / 5V 5A USB-C',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 60,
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
        boardName: 'Raspberry Pi 5',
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
      <GrittyBoardBody
        width={WIDTH}
        height={HEIGHT}
        title="Raspberry Pi 5"
        subtitle="RP1 GPIO • 3.3V"
        accent="#f97316"
        bodyFill="#14532d"
        icLabel="BCM2712"
        isRunning={isRunning}
      />
      {/* Authentic Pi 5 USB2 (top-left), USB3 (middle), GbE (bottom-right) reversed layout */}
      <rect x={28} y={338} width={34} height={26} rx={2} fill="#1e293b" stroke="#0b0e14" strokeWidth={1.8} />
      <text x={45} y={354} textAnchor="middle" fill="#cbd5e1" fontSize={5.8} fontWeight={800}>USB2</text>
      <rect x={70} y={338} width={34} height={26} rx={2} fill="#2563eb" stroke="#0b0e14" strokeWidth={1.8} />
      <text x={87} y={354} textAnchor="middle" fill="#ffffff" fontSize={5.8} fontWeight={800}>USB3</text>
      <rect x={112} y={338} width={38} height={26} rx={2} fill="#94a3b8" stroke="#0b0e14" strokeWidth={1.8} />
      <text x={131} y={354} textAnchor="middle" fill="#0f172a" fontSize={6} fontWeight={800}>GbE</text>
      {/* Top USB-C + Dual Micro-HDMI + Side Power Button */}
      <rect x={44} y={2} width={22} height={9} rx={2} fill="#94a3b8" stroke="#0b0e14" strokeWidth={1.4} />
      <rect x={74} y={2} width={16} height={8} rx={1.5} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={1.2} />
      <rect x={96} y={2} width={16} height={8} rx={1.5} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={1.2} />
      <rect x={26} y={294} width={26} height={20} rx={2} fill="#181b20" stroke="#0b0e14" strokeWidth={1.2} />
      <text x={39} y={307} textAnchor="middle" fill="#fb923c" fontSize={5.6} fontWeight={800}>RP1</text>
    </g>
  ),
};
