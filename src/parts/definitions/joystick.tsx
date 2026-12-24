import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

export interface JoystickProps extends Record<string, unknown> {
  xAxis: number;
  yAxis: number;
  pressed: boolean;
}

const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vcc', name: '+5V', shortLabel: '5V', type: 'power', maxV: 5.5, optional: false },
    { id: 'vrx', name: 'VRx (Analog X)', shortLabel: 'VRx', type: 'analog' },
    { id: 'vry', name: 'VRy (Analog Y)', shortLabel: 'VRy', type: 'analog' },
    { id: 'sw', name: 'SW (Button Active LOW)', shortLabel: 'SW', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 96, startOffset: 16, pitch: 22 }
);

export const joystickPart: PartDefinition<JoystickProps> = {
  id: 'joystick',
  name: '2-Axis Analog Joystick',
  category: 'input',
  description: 'KY-023 dual-potentiometer analog thumbstick with center push button.',
  pinoutNote: 'KY-023 5-pin header: GND, +5V, VRx, VRy, SW.',
  tags: ['joystick', 'ky-023', 'analog', 'thumbstick', 'input'],
  width: 120,
  height: 96,
  defaultProps: { xAxis: 0.5, yAxis: 0.5, pressed: false },
  propertySchema: [
    { key: 'xAxis', label: 'X Axis (0–1)', type: 'number', min: 0, max: 1, step: 0.1 },
    { key: 'yAxis', label: 'Y Axis (0–1)', type: 'number', min: 0, max: 1, step: 0.1 },
    { key: 'pressed', label: 'Center Button Pressed', type: 'boolean' },
  ],
  pins: PINS,
  bomSpec: () => ({
    partName: 'KY-023 Dual-Axis Analog Joystick Module',
    partNumber: 'KY-023',
    valueLabel: '2× 10kΩ Pots + SW',
    category: 'Switches & Inputs',
    approxCostUsd: 1.8,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const xPos = Math.min(0.98, Math.max(0.02, Number(instance.props.xAxis ?? 0.5)));
    const yPos = Math.min(0.98, Math.max(0.02, Number(instance.props.yAxis ?? 0.5)));
    return [
      { kind: 'resistor', id: `jx1_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.vrx, resistance: 10000 * (1 - xPos), pinAId: 'vcc', pinBId: 'vrx' },
      { kind: 'resistor', id: `jx2_${instance.instanceId}`, nodeA: pinNetMap.vrx, nodeB: pinNetMap.gnd, resistance: 10000 * xPos, pinAId: 'vrx', pinBId: 'gnd' },
      { kind: 'resistor', id: `jy1_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.vry, resistance: 10000 * (1 - yPos), pinAId: 'vcc', pinBId: 'vry' },
      { kind: 'resistor', id: `jy2_${instance.instanceId}`, nodeA: pinNetMap.vry, nodeB: pinNetMap.gnd, resistance: 10000 * yPos, pinAId: 'vry', pinBId: 'gnd' },
      { kind: 'resistor', id: `jsw_${instance.instanceId}`, nodeA: pinNetMap.sw, nodeB: pinNetMap.gnd, resistance: instance.props.pressed ? 0.5 : 1e8, pinAId: 'sw', pinBId: 'gnd' },
    ];
  },
  getLiveReading: (_r, props) => ({
    label: `X:${Math.round((props.xAxis ?? 0.5) * 100)}% Y:${Math.round((props.yAxis ?? 0.5) * 100)}%`,
    status: 'normal',
  }),
  renderSvg: ({ instance }) => {
    const dx = (Number(instance.props.xAxis ?? 0.5) - 0.5) * 16;
    const dy = (Number(instance.props.yAxis ?? 0.5) - 0.5) * 16;
    return (
      <g>
        <rect x={12} y={8} width={96} height={72} rx={8} fill="#1e2430" stroke="#0f172a" strokeWidth={2.2} />
        <circle cx={60} cy={44} r={24} fill="#111827" stroke="#334155" strokeWidth={1.6} />
        <circle cx={60 + dx} cy={44 + dy} r={14} fill="#334155" stroke="#0f172a" strokeWidth={2} />
        <circle cx={60 + dx} cy={44 + dy} r={5} fill="#fb923c" />
      </g>
    );
  },
};
