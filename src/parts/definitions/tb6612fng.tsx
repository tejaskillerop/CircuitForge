import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: 'VM', name: 'VM (Motor 2.5V–13.5V)', shortLabel: 'VM', type: 'power', maxV: 15 },
  { id: 'VCC', name: 'VCC (Logic 2.7V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
  { id: 'GND1', name: 'GND Left', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'AO1', name: 'AO1 (Motor A+)', shortLabel: 'AO1', type: 'output' },
  { id: 'AO2', name: 'AO2 (Motor A-)', shortLabel: 'AO2', type: 'output' },
  { id: 'BO2', name: 'BO2 (Motor B-)', shortLabel: 'BO2', type: 'output' },
  { id: 'BO1', name: 'BO1 (Motor B+)', shortLabel: 'BO1', type: 'output' },
  { id: 'GND2', name: 'GND Bottom', shortLabel: 'GND', type: 'ground' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'PWMA', name: 'PWMA (Motor A Speed)', shortLabel: 'PWMA', type: 'pwm' },
  { id: 'AIN2', name: 'AIN2 (Motor A Dir)', shortLabel: 'AIN2', type: 'digital' },
  { id: 'AIN1', name: 'AIN1 (Motor A Dir)', shortLabel: 'AIN1', type: 'digital' },
  { id: 'STBY', name: 'STBY (Pull HIGH to Enable)', shortLabel: 'STBY', type: 'digital' },
  { id: 'BIN1', name: 'BIN1 (Motor B Dir)', shortLabel: 'BIN1', type: 'digital' },
  { id: 'BIN2', name: 'BIN2 (Motor B Dir)', shortLabel: 'BIN2', type: 'digital' },
  { id: 'PWMB', name: 'PWMB (Motor B Speed)', shortLabel: 'PWMB', type: 'pwm' },
  { id: 'GND3', name: 'GND Right', shortLabel: 'GND', type: 'ground' },
];

const WIDTH = 148;
const HEIGHT = 180;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 16, 15, 1200);

export const tb6612fngPart: PartDefinition = {
  id: 'tb6612fng',
  name: 'TB6612FNG Motor Driver',
  category: 'ic',
  description: 'High-efficiency MOSFET dual DC/stepper motor driver (1.2A cont / 3.2A peak, low heat).',
  pinoutNote: 'SparkFun/Pololu TB6612FNG 16-pin breakout (8 left + 8 right): VM, VCC, GND, AO1/2, BO1/2, PWMA, AIN1/2, STBY, BIN1/2, PWMB. Simplified model.',
  tags: ['tb6612', 'tb6612fng', 'mosfet', 'motor driver', 'robotics'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'TB6612FNG Dual MOSFET Motor Driver Module',
    partNumber: 'TB6612FNG',
    valueLabel: '13.5V / 1.2A Cont',
    category: 'ICs & Logic',
    approxCostUsd: 3.2,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `tb_g_${instance.instanceId}`, nodeA: pinNetMap.GND1, nodeB: pinNetMap.GND3, resistance: 0.05, pinAId: 'GND1', pinBId: 'GND3' },
  ],
  getLiveReading: () => ({ label: 'TB6612 (Sim Model)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={WIDTH} height={HEIGHT} title="TB6612" subtitle="MOSFET DRV" accent="#fb923c" bodyFill="#3b161e" icLabel="TB6612" hasUsb={false} isRunning={isRunning} />
  ),
};
