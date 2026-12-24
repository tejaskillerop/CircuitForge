import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: 'EN', name: '!ENABL', shortLabel: 'EN', type: 'digital' },
  { id: 'M0', name: 'M0 Microstep', shortLabel: 'M0', type: 'digital' },
  { id: 'M1', name: 'M1 Microstep', shortLabel: 'M1', type: 'digital' },
  { id: 'M2', name: 'M2 Microstep', shortLabel: 'M2', type: 'digital' },
  { id: 'RST', name: '!RESET', shortLabel: 'RST', type: 'digital' },
  { id: 'SLP', name: '!SLEEP', shortLabel: 'SLP', type: 'digital' },
  { id: 'STEP', name: 'STEP Pulse', shortLabel: 'STP', type: 'digital' },
  { id: 'DIR', name: 'DIR Direction', shortLabel: 'DIR', type: 'digital' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'VMOT', name: 'VMOT (8.2V–45V Motor)', shortLabel: 'VMOT', type: 'power', maxV: 45, optional: false },
  { id: 'GND_M', name: 'GND Motor', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'B2', name: 'B2 Coil B-', shortLabel: 'B2', type: 'output' },
  { id: 'B1', name: 'B1 Coil B+', shortLabel: 'B1', type: 'output' },
  { id: 'A1', name: 'A1 Coil A+', shortLabel: 'A1', type: 'output' },
  { id: 'A2', name: 'A2 Coil A-', shortLabel: 'A2', type: 'output' },
  { id: 'FAULT', name: '!FAULT (No external VDD needed)', shortLabel: 'FLT', type: 'output' },
  { id: 'GND_L', name: 'GND Logic', shortLabel: 'GND', type: 'ground', optional: false },
];

const WIDTH = 148;
const HEIGHT = 180;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 16, 45, 2500);

export const driverDrv8825Part: PartDefinition = {
  id: 'driver-drv8825',
  name: 'DRV8825 Stepper Driver',
  category: 'ic',
  description: 'High-current 1/32 microstepping stepper driver carrier (8.2–45V VMOT, 2.5A peak).',
  pinoutNote: 'Pololu DRV8825 16-pin StepStick carrier (8 left + 8 right; internal 3.3V logic regulator, Pin 15 is !FAULT). Simplified model.',
  tags: ['drv8825', 'stepper driver', '1/32', 'nema17', 'cnc'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'DRV8825 Stepper Motor Driver Carrier (Purple)',
    partNumber: 'DRV8825-MOD',
    valueLabel: '8.2–45V / 2.5A / 1/32 Step',
    category: 'Motors & Actuators',
    approxCostUsd: 2.4,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `drv8825_g_${instance.instanceId}`, nodeA: pinNetMap.GND_M, nodeB: pinNetMap.GND_L, resistance: 0.05, pinAId: 'GND_M', pinBId: 'GND_L' },
  ],
  getLiveReading: () => ({ label: 'DRV8825 1/32 (Sim)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={WIDTH} height={HEIGHT} title="DRV8825" subtitle="1/32 STEP" accent="#c084fc" bodyFill="#2e1065" icLabel="8825" hasUsb={false} isRunning={isRunning} />
  ),
};
