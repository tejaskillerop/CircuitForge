import { MnaElement, PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: TI DRV8833 Dual H-Bridge Motor Driver Module (HW-111 12 pins)
 * Pull EEP (nSLEEP) HIGH (or tie to VCC) to enable outputs.
 */
const LEFT: SimplePinSpec[] = [
  { id: 'eep', name: 'EEP (nSLEEP Enable — tie HIGH)', shortLabel: 'EEP', type: 'digital' },
  { id: 'vcc', name: 'VCC (Motor Supply 2.7V–10.8V)', shortLabel: 'VCC', type: 'power', maxV: 10.8, optional: false },
  { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'in1', name: 'IN1 (Ch1 Control A)', shortLabel: 'IN1', type: 'pwm' },
  { id: 'in2', name: 'IN2 (Ch1 Control B)', shortLabel: 'IN2', type: 'pwm' },
  { id: 'ult', name: 'ULT (nFAULT Active LOW)', shortLabel: 'ULT', type: 'output' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'out1', name: 'OUT1 (Motor A+)', shortLabel: 'OUT1', type: 'output', maxMa: 1500 },
  { id: 'out2', name: 'OUT2 (Motor A-)', shortLabel: 'OUT2', type: 'output', maxMa: 1500 },
  { id: 'out3', name: 'OUT3 (Motor B+)', shortLabel: 'OUT3', type: 'output', maxMa: 1500 },
  { id: 'out4', name: 'OUT4 (Motor B-)', shortLabel: 'OUT4', type: 'output', maxMa: 1500 },
  { id: 'in4', name: 'IN4 (Ch2 Control B)', shortLabel: 'IN4', type: 'pwm' },
  { id: 'in3', name: 'IN3 (Ch2 Control A)', shortLabel: 'IN3', type: 'pwm' },
];

const WIDTH = 114;
const HEIGHT = 128;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 22, 18, 10.8, 1500);

export const drv8833Part: PartDefinition = {
  id: 'drv8833',
  name: 'DRV8833 Motor Driver',
  category: 'ic',
  description: 'Compact low-voltage dual H-bridge DC/stepper driver (2.7V–10.8V, 1.5A/ch). Tie EEP HIGH to wake.',
  pinoutNote:
    'Datasheet Ref: TI DRV8833 12-pin carrier (Left: EEP, VCC, GND, IN1, IN2, ULT; Right: OUT1..OUT4, IN4, IN3). EEP (nSLEEP) must be HIGH for outputs to turn on.',
  tags: ['drv8833', 'motor driver', 'h-bridge', 'dc motor', 'stepper', 'robotics'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'DRV8833 Dual H-Bridge Motor Driver',
    partNumber: 'HW-111-DRV8833',
    valueLabel: '2.7–10.8V • 1.5A/ch',
    category: 'Drivers & ICs',
    approxCostUsd: 2.0,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const gnd = runtime.pinVoltages.gnd ?? 0;
    const vcc = (runtime.pinVoltages.vcc ?? 0) - gnd;
    const eep = (runtime.pinVoltages.eep ?? 0) - gnd;
    const awake = vcc >= 2.7 && eep >= 1.8;
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `drv33_sup_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 900, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    for (const [inPin, outPin] of [
      ['in1', 'out1'],
      ['in2', 'out2'],
      ['in3', 'out3'],
      ['in4', 'out4'],
    ] as const) {
      const inHigh = ((runtime.pinVoltages[inPin] ?? 0) - gnd) >= 1.8;
      if (awake) {
        elements.push({ kind: 'voltage_source', id: `drv33_${outPin}_${instance.instanceId}`, posNode: pinNetMap[outPin], negNode: pinNetMap.gnd, voltage: inHigh ? vcc : 0, seriesResistance: 0.4, posPinId: outPin });
      } else {
        elements.push({ kind: 'resistor', id: `drv33_off_${outPin}_${instance.instanceId}`, nodeA: pinNetMap[outPin], nodeB: pinNetMap.gnd, resistance: 100_000, pinAId: outPin });
      }
    }
    return elements;
  },
  getLiveReading: (runtime) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const eep = (runtime.pinVoltages.eep ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vcc >= 2.7 ? (eep >= 1.8 ? `ACTIVE (${vcc.toFixed(1)}V)` : 'SLEEP (EEP LOW)') : 'Unpowered',
      status: vcc > 10.8 ? 'danger' : 'normal',
    };
  },
  renderSvg: ({ isRunning, runtime }) => {
    const awake = isRunning && (runtime.pinVoltages.vcc ?? 0) >= 2.7 && (runtime.pinVoltages.eep ?? 0) >= 1.8;
    return (
      <g>
        <rect x={8} y={6} width={WIDTH - 16} height={HEIGHT - 12} rx={4} fill="#991b1b" stroke="#0b0e14" strokeWidth={2.4} />
        <rect x={WIDTH / 2 - 18} y={40} width={36} height={44} rx={2} fill="#181b20" stroke="#0b0e14" strokeWidth={1.8} />
        <text x={WIDTH / 2} y={61} textAnchor="middle" fill="#f8fafc" fontSize={6.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">DRV8833</text>
        <text x={WIDTH / 2} y={73} textAnchor="middle" fill={awake ? '#4ade80' : '#fb923c'} fontSize={5.4} fontWeight={700}>{awake ? 'AWAKE' : 'nSLP'}</text>
      </g>
    );
  },
};
