import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: '12V', name: '+12V Motor Supply (5V–35V)', shortLabel: 'VMS', type: 'power', maxV: 35, optional: false },
  { id: 'GND', name: 'Power GND', shortLabel: 'GND', type: 'ground', optional: false },
  { id: '5V', name: '+5V Logic Out/In', shortLabel: '5V', type: 'power', maxV: 5.5 },
  { id: 'ENA', name: 'ENA (Motor A PWM)', shortLabel: 'ENA', type: 'pwm' },
  { id: 'IN1', name: 'IN1 (Motor A Dir 1)', shortLabel: 'IN1', type: 'digital' },
  { id: 'IN2', name: 'IN2 (Motor A Dir 2)', shortLabel: 'IN2', type: 'digital' },
  { id: 'IN3', name: 'IN3 (Motor B Dir 1)', shortLabel: 'IN3', type: 'digital' },
  { id: 'IN4', name: 'IN4 (Motor B Dir 2)', shortLabel: 'IN4', type: 'digital' },
  { id: 'ENB', name: 'ENB (Motor B PWM)', shortLabel: 'ENB', type: 'pwm' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'OUT1', name: 'OUT1 (Motor A+)', shortLabel: 'OUT1', type: 'output' },
  { id: 'OUT2', name: 'OUT2 (Motor A-)', shortLabel: 'OUT2', type: 'output' },
  { id: 'OUT3', name: 'OUT3 (Motor B+)', shortLabel: 'OUT3', type: 'output' },
  { id: 'OUT4', name: 'OUT4 (Motor B-)', shortLabel: 'OUT4', type: 'output' },
];

const WIDTH = 152;
const HEIGHT = 200;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 17, 35, 2000);

export const l298nPart: PartDefinition = {
  id: 'l298n',
  name: 'L298N Motor Driver Module',
  category: 'ic',
  description: 'Dual H-Bridge high-current DC/stepper motor driver module (up to 35V / 2A per channel).',
  pinoutNote: 'Red L298N PCB module (13 terminals): Power (+12V, GND, +5V), Logic (ENA, IN1–IN4, ENB), Motor outputs (OUT1–OUT4). Simplified model.',
  tags: ['l298n', 'h-bridge', 'motor driver', 'dc motor', 'stepper', 'robotics'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'L298N Dual H-Bridge Motor Driver Module',
    partNumber: 'L298N-MOD',
    valueLabel: '5–35V / 2A Dual Ch',
    category: 'ICs & Logic',
    approxCostUsd: 2.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vm = Math.max(0, (runtime.pinVoltages['12V'] ?? 12) - (runtime.pinVoltages.GND ?? 0));
    const in1 = (runtime.pinVoltages.IN1 ?? 0) > 2.0;
    const in2 = (runtime.pinVoltages.IN2 ?? 0) > 2.0;
    const driveV = in1 !== in2 ? Math.max(0, vm - 1.8) : 0;
    return [
      { kind: 'voltage_source', id: `l298_5v_${instance.instanceId}`, posNode: pinNetMap['5V'], negNode: pinNetMap.GND, voltage: vm >= 7 ? 5.0 : 0, seriesResistance: 0.2, posPinId: '5V' },
      { kind: 'voltage_source', id: `l298_m1_${instance.instanceId}`, posNode: pinNetMap.OUT1, negNode: pinNetMap.OUT2, voltage: in1 ? driveV : -driveV, seriesResistance: 0.8, posPinId: 'OUT1', negPinId: 'OUT2' },
    ];
  },
  getLiveReading: (runtime) => ({ label: `VM ${((runtime.pinVoltages['12V'] ?? 0) - (runtime.pinVoltages.GND ?? 0)).toFixed(1)}V (L298N)`, status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={WIDTH} height={HEIGHT} title="L298N" subtitle="2A H-BRIDGE" accent="#ef4444" bodyFill="#3b161e" icLabel="L298N" hasUsb={false} isRunning={isRunning} />
  ),
};
