import { PartDefinition, PinDefinition } from '../types';
import {
  buildSimplifiedMcuElements,
  mcuLiveReading,
  runMcuLogicChecker,
  SimplePinSpec,
} from '../helpers/stage8Helpers';

const EDGE_SPECS: SimplePinSpec[] = [
  { id: 'P3', name: 'P3 (ADC / Col 1)', shortLabel: 'P3', type: 'analog' },
  { id: 'P0', name: 'P0 (Touch / Analog Ring 0)', shortLabel: 'P0', type: 'analog' },
  { id: 'P4', name: 'P4 (ADC / Col 2)', shortLabel: 'P4', type: 'analog' },
  { id: 'P5', name: 'P5 (Button A)', shortLabel: 'P5', type: 'digital' },
  { id: 'P6', name: 'P6 (Row 4)', shortLabel: 'P6', type: 'digital' },
  { id: 'P7', name: 'P7 (Row 2)', shortLabel: 'P7', type: 'digital' },
  { id: 'P1', name: 'P1 (Touch / Analog Ring 1)', shortLabel: 'P1', type: 'analog' },
  { id: 'P8', name: 'P8 (GPIO)', shortLabel: 'P8', type: 'digital' },
  { id: 'P9', name: 'P9 (GPIO)', shortLabel: 'P9', type: 'digital' },
  { id: 'P10', name: 'P10 (ADC / Col 5)', shortLabel: 'P10', type: 'analog' },
  { id: 'P11', name: 'P11 (Button B)', shortLabel: 'P11', type: 'digital' },
  { id: 'P12', name: 'P12 (GPIO)', shortLabel: 'P12', type: 'digital' },
  { id: 'P2', name: 'P2 (Touch / Analog Ring 2)', shortLabel: 'P2', type: 'analog' },
  { id: 'P13', name: 'P13 (SPI SCK)', shortLabel: 'P13', type: 'digital' },
  { id: 'P14', name: 'P14 (SPI MISO)', shortLabel: 'P14', type: 'digital' },
  { id: 'P15', name: 'P15 (SPI MOSI)', shortLabel: 'P15', type: 'digital' },
  { id: 'P16', name: 'P16 (GPIO)', shortLabel: 'P16', type: 'digital' },
  { id: '3V', name: '3V Ring (3.3V Out, 90mA max)', shortLabel: '3V', type: 'power', maxV: 3.6, maxMa: 90 },
  { id: 'P17', name: 'P17 (+3.3V Pad)', shortLabel: '3V', type: 'power', maxV: 3.6 },
  { id: 'P18', name: 'P18 (+3.3V Pad)', shortLabel: '3V', type: 'power', maxV: 3.6 },
  { id: 'P19', name: 'P19 (I2C SCL)', shortLabel: 'SCL', type: 'digital' },
  { id: 'P20', name: 'P20 (I2C SDA)', shortLabel: 'SDA', type: 'digital' },
  { id: 'GND', name: 'GND Ring (0V)', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'GND_A', name: 'Edge GND A', shortLabel: 'GND', type: 'ground' },
  { id: 'GND_B', name: 'Edge GND B', shortLabel: 'GND', type: 'ground' },
];

const WIDTH = 216;
const HEIGHT = 172;
const PINS: PinDefinition[] = EDGE_SPECS.map((p, idx) => ({
  id: p.id,
  name: p.name,
  shortLabel: p.shortLabel ?? p.id,
  x: 12 + idx * 8,
  y: HEIGHT,
  side: 'bottom',
  electricalType: p.type,
  maxVoltage: p.maxV ?? 3.6,
  maxCurrentMa: p.maxMa ?? 15,
  optional: p.optional ?? true,
}));

export const microbitPart: PartDefinition = {
  id: 'microbit',
  name: 'BBC micro:bit v2',
  category: 'brain',
  description: 'nRF52833 3.3V board with 5×5 LED matrix, A/B buttons, and 25-pin edge connector.',
  pinoutNote:
    'BBC micro:bit 25-contact edge connector (5 large alligator/banana rings P0, P1, P2, 3V, GND + 20 narrow edge pads P3–P20 & extra 3V/GND). Strictly 3.3V logic (~15mA max/pin). Simplified behavioral model.',
  tags: ['microbit', 'bbc', 'nrf52833', '3.3v', 'led-matrix', 'education'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { p0High: true },
  propertySchema: [{ key: 'p0High', label: 'P0 Output HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'BBC micro:bit v2 (nRF52833)',
    partNumber: 'MBIT-V2',
    valueLabel: '3.3V Logic / Edge Connector',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 16,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc33Pin: '3V',
      gndPins: ['GND', 'GND_A', 'GND_B'],
      activeGpioPin: 'P0',
      gpioActive: Boolean(instance.props.p0High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V', '3V'),
  checkerRules: [
    ({ instance, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'BBC micro:bit',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 3.3,
        adcMaxVoltage: 3.3,
        maxPinCurrentMa: 15,
      }),
  ],
  renderSvg: ({ isRunning }) => (
    <g>
      <rect x={4} y={4} width={WIDTH - 8} height={HEIGHT - 16} rx={12} fill="#18202c" stroke="#0b101b" strokeWidth={2.4} />
      <rect x={WIDTH / 2 - 26} y={32} width={52} height={46} rx={4} fill="#111827" stroke="#334155" strokeWidth={1.2} />
      {Array.from({ length: 25 }, (_, i) => {
        const r = Math.floor(i / 5);
        const c = i % 5;
        const lit = isRunning && (r === c || r + c === 4);
        return (
          <rect
            key={i}
            x={WIDTH / 2 - 19 + c * 9}
            y={38 + r * 8}
            width={4.5}
            height={5.5}
            rx={1}
            fill={lit ? '#ef4444' : '#334155'}
          />
        );
      })}
      <circle cx={34} cy={55} r={8} fill="#334155" stroke="#0f172a" strokeWidth={1.4} />
      <text x={34} y={58} textAnchor="middle" fill="#f8fafc" fontSize={7} fontWeight={800}>A</text>
      <circle cx={WIDTH - 34} cy={55} r={8} fill="#334155" stroke="#0f172a" strokeWidth={1.4} />
      <text x={WIDTH - 34} y={58} textAnchor="middle" fill="#f8fafc" fontSize={7} fontWeight={800}>B</text>
      <text x={WIDTH / 2} y={22} textAnchor="middle" fill="#f8fafc" fontSize={8.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">micro:bit v2</text>
      {/* Gold edge connector bar */}
      <rect x={10} y={HEIGHT - 24} width={WIDTH - 20} height={14} rx={3} fill="#b45309" stroke="#0f172a" strokeWidth={1.2} />
      {[20, 60, 108, 152, 192].map((cx, idx) => (
        <circle key={idx} cx={cx} cy={HEIGHT - 17} r={5} fill="#facc15" stroke="#0f172a" strokeWidth={1.1} />
      ))}
    </g>
  ),
};
