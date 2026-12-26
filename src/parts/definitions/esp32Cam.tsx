import { PartDefinition } from '../types';
import {
  buildDualRowPins,
  buildSimplifiedMcuElements,
  mcuLiveReading,
  runMcuLogicChecker,
  SimplePinSpec,
} from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: AI-Thinker ESP32-CAM (ESP32-S + OV2640 Camera + microSD)
 * 16 Header Pins (3.3V IO strictly; GPIO4 = Onboard High-Power Flash LED; GPIO0 = BOOT)
 */
const LEFT: SimplePinSpec[] = [
  { id: '5V', name: '5V Power Input (Min 1A)', shortLabel: '5V', type: 'power', maxV: 5.5, maxMa: 1000 },
  { id: 'GND', name: 'Ground (GND Left)', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'GPIO12', name: 'GPIO12 (SD D2 / Strapping)', shortLabel: 'IO12', type: 'digital', maxV: 3.6 },
  { id: 'GPIO13', name: 'GPIO13 (SD D3)', shortLabel: 'IO13', type: 'digital', maxV: 3.6 },
  { id: 'GPIO15', name: 'GPIO15 (SD CMD)', shortLabel: 'IO15', type: 'digital', maxV: 3.6 },
  { id: 'GPIO14', name: 'GPIO14 (SD CLK)', shortLabel: 'IO14', type: 'digital', maxV: 3.6 },
  { id: 'GPIO2', name: 'GPIO2 (SD D0 / LED)', shortLabel: 'IO2', type: 'digital', maxV: 3.6 },
  { id: 'GPIO4', name: 'GPIO4 (Flash LED)', shortLabel: 'IO4', type: 'pwm', maxV: 3.6 },
];

const RIGHT: SimplePinSpec[] = [
  { id: '3V3', name: '3.3V Regulated Power', shortLabel: '3V3', type: 'power', maxV: 3.6 },
  { id: 'GPIO16', name: 'GPIO16 (PSRAM / UART2 RX)', shortLabel: 'IO16', type: 'digital', maxV: 3.6 },
  { id: 'GPIO0', name: 'GPIO0 (Pull LOW to Flash)', shortLabel: 'IO0', type: 'digital', maxV: 3.6 },
  { id: 'GND2', name: 'Ground (GND 2)', shortLabel: 'GND', type: 'ground' },
  { id: 'VCC_OUT', name: 'VCC Out (3.3V/5V Jumper)', shortLabel: 'VCC', type: 'power', maxV: 5.5 },
  { id: 'U0R', name: 'GPIO3 (UART0 RX)', shortLabel: 'U0R', type: 'digital', maxV: 3.6 },
  { id: 'U0T', name: 'GPIO1 (UART0 TX)', shortLabel: 'U0T', type: 'digital', maxV: 3.6 },
  { id: 'GND3', name: 'Ground (GND 3)', shortLabel: 'GND', type: 'ground' },
];

const WIDTH = 128;
const HEIGHT = 178;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 36, 17, 3.6, 20);

export const esp32CamPart: PartDefinition<{ flashOn: boolean }> = {
  id: 'esp32-cam',
  name: 'ESP32-CAM (OV2640)',
  category: 'brain',
  description: 'AI-Thinker ESP32-S Wi-Fi/BLE camera board with OV2640 2MP lens, microSD cage, and GPIO4 flash LED.',
  pinoutNote:
    'Datasheet Ref: AI-Thinker ESP32-CAM 16-pin layout (left: 5V, GND, IO12, IO13, IO15, IO14, IO2, IO4; right: 3V3, IO16, IO0, GND, VCC, U0R, U0T, GND). 3.3V logic ONLY. Simplified behavioral model (camera video streaming & PSRAM not emulated).',
  tags: ['esp32', 'esp32-cam', 'ov2640', 'camera', 'wifi', 'vision'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { flashOn: false },
  propertySchema: [{ key: 'flashOn', label: 'Flash LED (GPIO4)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'AI-Thinker ESP32-CAM + OV2640',
    partNumber: 'ESP32-CAM-OV2640',
    valueLabel: '3.3V IO • 16-Pin + Camera',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 8.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: '5V',
      vcc33Pin: '3V3',
      gndPins: ['GND', 'GND2', 'GND3'],
      activeGpioPin: 'GPIO4',
      gpioActive: Boolean(instance.props.flashOn),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime, props) => ({
    label: props.flashOn ? `FLASH ON • ${mcuLiveReading(runtime, '3V3', '3V3').label}` : mcuLiveReading(runtime, '3V3', '3V3').label,
    status: 'normal',
  }),
  checkerRules: [
    ({ instance, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'ESP32-CAM',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 3.3,
        maxPinCurrentMa: 20,
      }),
  ],
  renderSvg: ({ instance, isRunning }) => {
    const flash = isRunning && Boolean(instance.props.flashOn);
    return (
      <g>
        <rect x={8} y={10} width={WIDTH - 16} height={HEIGHT - 16} rx={5} fill="#181b20" stroke="#0b0e14" strokeWidth={2.4} />
        {/* Silver microSD card slot cage top */}
        <rect x={WIDTH / 2 - 26} y={14} width={52} height={26} rx={2} fill="#94a3b8" stroke="#0b0e14" strokeWidth={1.6} />
        {/* Orange Kapton Camera Ribbon + OV2640 Lens Square */}
        <rect x={WIDTH / 2 - 14} y={42} width={28} height={22} fill="#d97706" stroke="#0b0e14" strokeWidth={1.4} />
        <rect x={WIDTH / 2 - 20} y={62} width={40} height={40} rx={4} fill="#090d16" stroke="#0b0e14" strokeWidth={2.2} />
        <circle cx={WIDTH / 2} cy={82} r={14} fill="#1e293b" stroke="#475569" strokeWidth={1.4} />
        <circle cx={WIDTH / 2} cy={82} r={7.5} fill="#020617" stroke="#38bdf8" strokeWidth={1.2} />
        <circle cx={WIDTH / 2 - 2.5} cy={79.5} r={2.2} fill="#38bdf8" opacity={0.7} />
        {/* Flash White SMD LED */}
        <rect x={WIDTH / 2 - 8} y={114} width={16} height={14} rx={2} fill={flash ? '#fef08a' : '#eab308'} stroke="#0b0e14" strokeWidth={1.4} />
        {flash && <circle cx={WIDTH / 2} cy={121} r={20} fill="#fde047" opacity={0.28} />}
        <text x={WIDTH / 2} y={146} textAnchor="middle" fill="#f8fafc" fontSize={7.8} fontWeight={800} fontFamily="JetBrains Mono, monospace">ESP32-CAM</text>
        <text x={WIDTH / 2} y={157} textAnchor="middle" fill="#fb923c" fontSize={5.8} fontWeight={700} fontFamily="JetBrains Mono, monospace">OV2640 • 3.3V</text>
      </g>
    );
  },
};
