import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

export interface Mg996rProps extends Record<string, unknown> {
  angleDeg: number;
}

const PINS = buildSingleRowPins(
  [
    { id: 'signal', name: 'Orange: PWM Signal (50Hz)', shortLabel: 'SIG', type: 'pwm' },
    { id: 'vcc', name: 'Red: +5V–7.2V (High Current!)', shortLabel: 'VCC', type: 'power', maxV: 7.2, optional: false },
    { id: 'gnd', name: 'Brown: GND', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 24, pitch: 22 }
);

export const servoMg996rPart: PartDefinition<Mg996rProps> = {
  id: 'servo-mg996r',
  name: 'MG996R Metal-Gear Servo',
  category: 'output',
  description: 'High-torque 10 kg·cm metal-gear servo motor (4.8V–7.2V, 2.5A stall — use external 5V PSU!).',
  pinoutNote: 'MG996R standard 3-wire JR/Futaba connector: Orange=Signal, Red=VCC (4.8–7.2V), Brown=GND.',
  tags: ['servo', 'mg996r', 'metal gear', 'high torque', 'actuator'],
  width: 96,
  height: 88,
  defaultProps: { angleDeg: 90 },
  propertySchema: [{ key: 'angleDeg', label: 'Target Angle (°)', type: 'number', unit: '°', min: 0, max: 180, step: 15 }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'MG996R Metal-Gear High-Torque Servo',
    partNumber: 'MG996R',
    valueLabel: '4.8–7.2V / 10kg·cm',
    category: 'Motors & Actuators',
    approxCostUsd: 5.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `mg996_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 18, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: (_r, props) => ({ label: `MG996R ${props.angleDeg ?? 90}°`, status: 'normal' }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={12} y={14} width={72} height={52} rx={6} fill="#18181b" stroke="#0f172a" strokeWidth={2.4} />
      <circle cx={64} cy={36} r={14} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.8} />
      <line x1={64} y1={36} x2={64} y2={22} stroke="#fb923c" strokeWidth={4} strokeLinecap="round" transform={`rotate(${Number(instance.props.angleDeg ?? 90) - 90} 64 36)`} />
      <text x={34} y={42} textAnchor="middle" fill="#f8fafc" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">MG996R</text>
    </g>
  ),
};
