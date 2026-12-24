import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

export interface Ttp223Props extends Record<string, unknown> {
  touched: boolean;
}

const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'io', name: 'I/O (Output HIGH on touch)', shortLabel: 'I/O', type: 'digital' },
    { id: 'vcc', name: 'VCC (2.0V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 78, startOffset: 22, pitch: 22 }
);

export const touchTtp223Part: PartDefinition<Ttp223Props> = {
  id: 'touch-ttp223',
  name: 'TTP223 Touch Sensor',
  category: 'input',
  description: 'Capacitive touch switch module (outputs HIGH at VCC level when touched).',
  pinoutNote: 'TTP223B 3-pin header: GND, I/O, VCC (2.0V–5.5V).',
  tags: ['touch', 'ttp223', 'capacitive', 'sensor', 'input'],
  width: 88,
  height: 78,
  defaultProps: { touched: false },
  propertySchema: [{ key: 'touched', label: 'Finger Touched', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'TTP223 Capacitive Touch Sensor Module',
    partNumber: 'TTP223B',
    valueLabel: '2.0–5.5V Active HIGH',
    category: 'Switches & Inputs',
    approxCostUsd: 0.4,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vcc = Math.max(0, (runtime.pinVoltages.vcc ?? 5) - (runtime.pinVoltages.gnd ?? 0));
    return [
      { kind: 'resistor', id: `ttp_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 50000, pinAId: 'vcc', pinBId: 'gnd' },
      { kind: 'voltage_source', id: `ttp_out_${instance.instanceId}`, posNode: pinNetMap.io, negNode: pinNetMap.gnd, voltage: instance.props.touched ? Math.min(5.5, vcc) : 0, seriesResistance: 40, posPinId: 'io' },
    ];
  },
  getLiveReading: (_r, props) => ({ label: props.touched ? 'TOUCHED (HIGH)' : 'IDLE (LOW)', status: 'normal' }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={12} y={8} width={64} height={54} rx={6} fill="#991b1b" stroke="#0f172a" strokeWidth={2.2} />
      <circle cx={44} cy={35} r={16} fill={instance.props.touched ? '#fb923c' : '#cbd5e1'} fillOpacity={0.25} stroke="#f8fafc" strokeWidth={1.6} />
      <text x={44} y={38} textAnchor="middle" fill="#f8fafc" fontSize={7} fontWeight={800} fontFamily="JetBrains Mono, monospace">TOUCH</text>
    </g>
  ),
};
