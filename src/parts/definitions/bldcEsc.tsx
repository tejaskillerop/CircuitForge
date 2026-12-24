import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: 'bat_pos', name: 'Battery + (2S–4S LiPo 7.4–16.8V)', shortLabel: 'BAT+', type: 'power', maxV: 17, optional: false },
  { id: 'bat_neg', name: 'Battery - (GND)', shortLabel: 'BAT-', type: 'ground', optional: false },
  { id: 'sig', name: 'PWM Throttle Signal (50Hz)', shortLabel: 'SIG', type: 'pwm' },
  { id: 'bec_5v', name: 'BEC +5V Out (2A)', shortLabel: '5V', type: 'power', maxV: 5.5 },
  { id: 'gnd_sig', name: 'Signal GND', shortLabel: 'GND', type: 'ground' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'ph_a', name: 'Motor Phase A', shortLabel: 'PHA', type: 'output' },
  { id: 'ph_b', name: 'Motor Phase B', shortLabel: 'PHB', type: 'output' },
  { id: 'ph_c', name: 'Motor Phase C', shortLabel: 'PHC', type: 'output' },
];

const WIDTH = 148;
const HEIGHT = 140;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 18, 17, 30000);

export const bldcEscPart: PartDefinition = {
  id: 'bldc-esc',
  name: '30A Brushless ESC + BLDC',
  category: 'output',
  description: '3-phase brushless DC ESC with 5V BEC & servo-PWM throttle control (2S–4S LiPo).',
  pinoutNote: '30A SimonK/BLHeli ESC (8 connections): BAT+/BAT-, 3-wire BEC/PWM (SIG, 5V, GND), 3-phase motor wires (A, B, C). Simplified model.',
  tags: ['bldc', 'esc', 'brushless', 'drone', '30a', 'motor'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: '30A Brushless ESC + 2212 BLDC Motor',
    partNumber: 'ESC-30A-BLDC',
    valueLabel: '30A 2–4S LiPo / 5V BEC',
    category: 'Motors & Actuators',
    approxCostUsd: 12.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `esc_g_${instance.instanceId}`, nodeA: pinNetMap.bat_neg, nodeB: pinNetMap.gnd_sig, resistance: 0.05, pinAId: 'bat_neg', pinBId: 'gnd_sig' },
    { kind: 'voltage_source', id: `esc_bec_${instance.instanceId}`, posNode: pinNetMap.bec_5v, negNode: pinNetMap.bat_neg, voltage: 5.0, seriesResistance: 0.2, posPinId: 'bec_5v' },
  ],
  getLiveReading: () => ({ label: '30A ESC + 5V BEC (Sim)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={WIDTH} height={HEIGHT} title="30A ESC" subtitle="3-PH BLDC" accent="#facc15" bodyFill="#18181b" hasUsb={false} isRunning={isRunning} />
  ),
};
