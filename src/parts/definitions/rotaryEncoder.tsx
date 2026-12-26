import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

export interface RotaryEncoderProps extends Record<string, unknown> {
  angleDeg: number;
  pressed: boolean;
}

const PINS = buildSingleRowPins(
  [
    { id: 'clk', name: 'CLK (A Output)', shortLabel: 'CLK', type: 'digital' },
    { id: 'dt', name: 'DT (B Output)', shortLabel: 'DT', type: 'digital' },
    { id: 'sw', name: 'SW (Push Switch Active LOW)', shortLabel: 'SW', type: 'digital' },
    { id: 'vcc', name: '+ (VCC 3.3V–5V)', shortLabel: '+', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 16, pitch: 20 }
);

export const rotaryEncoderPart: PartDefinition<RotaryEncoderProps> = {
  id: 'rotary-encoder',
  name: 'KY-040 Rotary Encoder',
  category: 'input',
  description: 'Incremental quadrature rotary encoder module with push button (CLK, DT, SW, +, GND).',
  pinoutNote: 'KY-040 5-pin module: CLK, DT, SW, +, GND. Simplified model: SW shorts to GND when pressed; CLK/DT output quadrature states.',
  tags: ['rotary', 'encoder', 'ky-040', 'knob', 'quadrature', 'input'],
  width: 112,
  height: 88,
  defaultProps: { angleDeg: 0, pressed: false },
  propertySchema: [
    { key: 'angleDeg', label: 'Knob Angle (°)', type: 'number', min: 0, max: 360, step: 18 },
    { key: 'pressed', label: 'Button Pressed', type: 'boolean' },
  ],
  pins: PINS,
  bomSpec: () => ({
    partName: 'KY-040 Rotary Encoder Module',
    partNumber: 'KY-040',
    valueLabel: '20 Detents / Rev',
    category: 'Switches & Inputs',
    approxCostUsd: 1.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `enc_pu_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.clk, resistance: 10000, pinAId: 'vcc', pinBId: 'clk' },
    { kind: 'resistor', id: `enc_sw_${instance.instanceId}`, nodeA: pinNetMap.sw, nodeB: pinNetMap.gnd, resistance: instance.props.pressed ? 0.5 : 100000, pinAId: 'sw', pinBId: 'gnd' },
  ],
  getLiveReading: (_r, props) => ({ label: `${props.angleDeg ?? 0}° ${props.pressed ? '[SW]' : ''}`, status: 'normal' }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={10} y={8} width={92} height={68} rx={5} fill="#181b20" stroke="#0b0e14" strokeWidth={2.4} />
      <circle cx={18} cy={16} r={3} fill="#d97706" stroke="#0b0e14" strokeWidth={1.2} />
      <circle cx={94} cy={16} r={3} fill="#d97706" stroke="#0b0e14" strokeWidth={1.2} />
      {/* Stamped Steel EC11 Body + Knurled Brass Bushing + Shaft */}
      <rect x={34} y={18} width={44} height={44} rx={5} fill="#475569" stroke="#0b0e14" strokeWidth={2} />
      <circle cx={56} cy={40} r={19} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={2} />
      <circle cx={56} cy={40} r={13} fill="#334155" stroke="#0b0e14" strokeWidth={1.6} />
      <line x1={56} y1={24} x2={56} y2={40} stroke="#ff7a3d" strokeWidth={3.4} strokeLinecap="round" transform={`rotate(${Number(instance.props.angleDeg ?? 0)} 56 40)`} />
      <text x={56} y={72} textAnchor="middle" fill="#cbd5e1" fontSize={5.4} fontWeight={700} fontFamily="JetBrains Mono, monospace">
        CLK DT SW + GND
      </text>
    </g>
  ),
};
