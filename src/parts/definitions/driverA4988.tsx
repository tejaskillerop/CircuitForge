import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: 'ENABLE', name: '!ENABLE (LOW=On)', shortLabel: 'EN', type: 'digital' },
  { id: 'MS1', name: 'MS1 Microstep', shortLabel: 'MS1', type: 'digital' },
  { id: 'MS2', name: 'MS2 Microstep', shortLabel: 'MS2', type: 'digital' },
  { id: 'MS3', name: 'MS3 Microstep', shortLabel: 'MS3', type: 'digital' },
  { id: 'RESET', name: '!RESET', shortLabel: 'RST', type: 'digital' },
  { id: 'SLEEP', name: '!SLEEP (Tie to RST)', shortLabel: 'SLP', type: 'digital' },
  { id: 'STEP', name: 'STEP Pulse', shortLabel: 'STP', type: 'digital' },
  { id: 'DIR', name: 'DIR Direction', shortLabel: 'DIR', type: 'digital' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'VMOT', name: 'VMOT (8V–35V Motor)', shortLabel: 'VMOT', type: 'power', maxV: 35, optional: false },
  { id: 'GND_M', name: 'GND Motor', shortLabel: 'GND', type: 'ground', optional: false },
  { id: '2B', name: '2B Coil B-', shortLabel: '2B', type: 'output' },
  { id: '2A', name: '2A Coil B+', shortLabel: '2A', type: 'output' },
  { id: '1A', name: '1A Coil A+', shortLabel: '1A', type: 'output' },
  { id: '1B', name: '1B Coil A-', shortLabel: '1B', type: 'output' },
  { id: 'VDD', name: 'VDD (3V–5.5V Logic)', shortLabel: 'VDD', type: 'power', maxV: 5.5, optional: false },
  { id: 'GND_L', name: 'GND Logic', shortLabel: 'GND', type: 'ground', optional: false },
];

const WIDTH = 148;
const HEIGHT = 180;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 16, 35, 2000);

export const driverA4988Part: PartDefinition = {
  id: 'driver-a4988',
  name: 'A4988 Stepper Driver',
  category: 'ic',
  description: 'Step/Dir microstepping bipolar stepper driver (up to 1/16 step, 8–35V VMOT, 2A peak).',
  pinoutNote: 'Pololu A4988 16-pin StepStick carrier (8 left logic + 8 right motor/power). Always use a 100µF cap across VMOT/GND! Simplified model.',
  tags: ['a4988', 'stepper driver', 'stepstick', 'nema17', 'cnc', '3d printer'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'A4988 Stepper Motor Driver Carrier (StepStick)',
    partNumber: 'A4988-RED',
    valueLabel: '8–35V / 2A / 1/16 Step',
    category: 'Motors & Actuators',
    approxCostUsd: 1.8,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `a4988_g_${instance.instanceId}`, nodeA: pinNetMap.GND_M, nodeB: pinNetMap.GND_L, resistance: 0.05, pinAId: 'GND_M', pinBId: 'GND_L' },
  ],
  getLiveReading: () => ({ label: 'A4988 Step/Dir (Sim)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={WIDTH} height={HEIGHT} title="A4988" subtitle="1/16 STEPPER" accent="#ef4444" bodyFill="#3b161e" icLabel="A4988" hasUsb={false} isRunning={isRunning} />
  ),
};
