import { PartDefinition } from '../types';
import {
  buildDualRowPins,
  buildSimplifiedMcuElements,
  mcuLiveReading,
  runMcuLogicChecker,
  SimplePinSpec,
} from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: Arduino Nano ESP32 (ABX00083 / u-blox NORA-W106 ESP32-S3)
 * Left J1 (1..15): D13, 3V3, AREF, A0..A7, VBUS, B1, GND, VIN
 * Right J2 (1..15): D12, D11, D10, D9, D8, D7, D6, D5, D4, D3, D2, GND2, RST, D0, D1
 */
const LEFT: SimplePinSpec[] = [
  { id: 'D13', name: 'D13 / SCK (GPIO48)', shortLabel: 'D13', type: 'digital', maxV: 3.6, maxMa: 20 },
  { id: '3V3', name: '+3V3 Regulated Output', shortLabel: '3V3', type: 'power', maxV: 3.6, maxMa: 500 },
  { id: 'AREF', name: 'AREF Reference', shortLabel: 'AREF', type: 'analog', maxV: 3.6 },
  { id: 'A0', name: 'A0 (GPIO1 / ADC)', shortLabel: 'A0', type: 'analog', maxV: 3.6 },
  { id: 'A1', name: 'A1 (GPIO2 / ADC)', shortLabel: 'A1', type: 'analog', maxV: 3.6 },
  { id: 'A2', name: 'A2 (GPIO3 / ADC)', shortLabel: 'A2', type: 'analog', maxV: 3.6 },
  { id: 'A3', name: 'A3 (GPIO4 / ADC)', shortLabel: 'A3', type: 'analog', maxV: 3.6 },
  { id: 'A4', name: 'A4 / SDA (GPIO11)', shortLabel: 'A4', type: 'analog', maxV: 3.6 },
  { id: 'A5', name: 'A5 / SCL (GPIO12)', shortLabel: 'A5', type: 'analog', maxV: 3.6 },
  { id: 'A6', name: 'A6 (GPIO13)', shortLabel: 'A6', type: 'analog', maxV: 3.6 },
  { id: 'A7', name: 'A7 (GPIO14)', shortLabel: 'A7', type: 'analog', maxV: 3.6 },
  { id: 'VBUS', name: 'VBUS (+5V USB Out)', shortLabel: 'VBUS', type: 'power', maxV: 5.5, maxMa: 500 },
  { id: 'B1', name: 'B1 / BOOT (GPIO0)', shortLabel: 'B1', type: 'digital', maxV: 3.6 },
  { id: 'GND', name: 'Ground (GND)', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'VIN', name: 'VIN Supply Input (6V–21V)', shortLabel: 'VIN', type: 'power', maxV: 21 },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'D12', name: 'D12 / CIPO (GPIO47)', shortLabel: 'D12', type: 'digital', maxV: 3.6 },
  { id: 'D11', name: 'D11 / COPI (GPIO38)', shortLabel: 'D11', type: 'pwm', maxV: 3.6 },
  { id: 'D10', name: 'D10 (GPIO21 / PWM)', shortLabel: 'D10', type: 'pwm', maxV: 3.6 },
  { id: 'D9', name: 'D9 (GPIO18 / PWM)', shortLabel: 'D9', type: 'pwm', maxV: 3.6 },
  { id: 'D8', name: 'D8 (GPIO17)', shortLabel: 'D8', type: 'digital', maxV: 3.6 },
  { id: 'D7', name: 'D7 (GPIO10)', shortLabel: 'D7', type: 'digital', maxV: 3.6 },
  { id: 'D6', name: 'D6 (GPIO9 / PWM)', shortLabel: 'D6', type: 'pwm', maxV: 3.6 },
  { id: 'D5', name: 'D5 (GPIO8 / PWM)', shortLabel: 'D5', type: 'pwm', maxV: 3.6 },
  { id: 'D4', name: 'D4 (GPIO7)', shortLabel: 'D4', type: 'digital', maxV: 3.6 },
  { id: 'D3', name: 'D3 (GPIO6 / PWM)', shortLabel: 'D3', type: 'pwm', maxV: 3.6 },
  { id: 'D2', name: 'D2 (GPIO5 / PWM)', shortLabel: 'D2', type: 'pwm', maxV: 3.6 },
  { id: 'GND2', name: 'Ground (GND 2)', shortLabel: 'GND', type: 'ground' },
  { id: 'RST', name: 'RESET (Active LOW)', shortLabel: 'RST', type: 'digital', maxV: 3.6 },
  { id: 'D0', name: 'D0 / RX (GPIO44)', shortLabel: 'RX', type: 'digital', maxV: 3.6 },
  { id: 'D1', name: 'D1 / TX (GPIO43)', shortLabel: 'TX', type: 'digital', maxV: 3.6 },
];

const WIDTH = 114;
const HEIGHT = 266;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 28, 16, 3.6, 20);

export const arduinoNanoEsp32Part: PartDefinition = {
  id: 'arduino-nano-esp32',
  name: 'Arduino Nano ESP32',
  category: 'brain',
  description: 'ESP32-S3 (NORA-W106) Nano-footprint Wi-Fi/BLE board with strictly 3.3V I/O logic and USB-C.',
  pinoutNote:
    'Datasheet Ref: Arduino ABX00083 (30 pins: J1 D13..VIN, J2 D12..TX). Logic level is STRICTLY 3.3V. Simplified model: Wi-Fi/BLE radio stacks are not emulated; core 3.3V rails and D13 output state are simulated.',
  tags: ['arduino', 'nano', 'esp32', 'esp32-s3', 'abx00083', '3.3v', 'wifi'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { d13High: true },
  propertySchema: [{ key: 'd13High', label: 'D13 Built-in LED HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Arduino Nano ESP32 (ABX00083)',
    partNumber: 'ABX00083',
    valueLabel: 'ESP32-S3 • 3.3V Logic • 30P',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 18,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: 'VBUS',
      vcc33Pin: '3V3',
      gndPins: ['GND', 'GND2'],
      activeGpioPin: 'D13',
      gpioActive: Boolean(instance.props.d13High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V3', '3.3V'),
  checkerRules: [
    ({ instance, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'Arduino Nano ESP32',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 3.3,
        maxPinCurrentMa: 20,
      }),
  ],
  renderSvg: ({ instance, isRunning }) => (
    <g>
      <rect x={4} y={6} width={WIDTH - 8} height={HEIGHT - 12} rx={6} fill="#0f4c5c" stroke="#0b0e14" strokeWidth={2.4} />
      {/* USB-C Top Plug */}
      <rect x={WIDTH / 2 - 14} y={1} width={28} height={14} rx={3} fill="#94a3b8" stroke="#0b0e14" strokeWidth={1.8} />
      <rect x={WIDTH / 2 - 9} y={3} width={18} height={6} rx={1.5} fill="#334155" />
      {/* Metallic NORA-W106 RF Shield Can */}
      <rect x={WIDTH / 2 - 22} y={34} width={44} height={58} rx={3} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={1.8} />
      <text x={WIDTH / 2} y={59} textAnchor="middle" fill="#1e293b" fontSize={6.2} fontWeight={800} fontFamily="JetBrains Mono, monospace">NORA-W106</text>
      <text x={WIDTH / 2} y={70} textAnchor="middle" fill="#475569" fontSize={5.4} fontWeight={700} fontFamily="JetBrains Mono, monospace">ESP32-S3</text>
      {/* Tactile Reset Button */}
      <rect x={WIDTH / 2 - 8} y={110} width={16} height={14} rx={2} fill="#334155" stroke="#0b0e14" strokeWidth={1.4} />
      <circle cx={WIDTH / 2} cy={117} r={3.6} fill="#f8fafc" stroke="#0b0e14" strokeWidth={1} />
      {/* Status LEDs */}
      <circle cx={WIDTH / 2 - 10} cy={140} r={3} fill={isRunning ? '#22c55e' : '#334155'} stroke="#0b0e14" strokeWidth={1} />
      <circle cx={WIDTH / 2 + 10} cy={140} r={3} fill={isRunning && instance.props.d13High ? '#ff7a3d' : '#3a2217'} stroke="#0b0e14" strokeWidth={1} />
      <text x={WIDTH / 2} y={175} textAnchor="middle" fill="#f8fafc" fontSize={8.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">NANO</text>
      <text x={WIDTH / 2} y={187} textAnchor="middle" fill="#5eead4" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">ESP32</text>
      <text x={WIDTH / 2} y={200} textAnchor="middle" fill="#fb923c" fontSize={6} fontWeight={700} fontFamily="JetBrains Mono, monospace">3.3V IO ONLY</text>
    </g>
  ),
};
