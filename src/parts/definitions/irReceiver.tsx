import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

const PINS = buildSingleRowPins(
  [
    { id: 'out', name: 'Pin 1: OUT (38kHz Demod)', shortLabel: 'OUT', type: 'digital' },
    { id: 'gnd', name: 'Pin 2: GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vcc', name: 'Pin 3: VCC (2.7V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 76, startOffset: 20, pitch: 22 }
);

export const irReceiverPart: PartDefinition = {
  id: 'ir-receiver',
  name: 'VS1838B IR Receiver + Remote',
  category: 'input',
  description: '38 kHz NEC/RC5 infrared remote receiver diode module (OUT pulls LOW on key press).',
  pinoutNote: 'VS1838B / TSOP1838 front-dome facing you: 1 = OUT, 2 = GND, 3 = VCC (2.7–5.5V). Simplified model.',
  tags: ['ir', 'infrared', 'remote', 'vs1838b', 'tsop', '38khz'],
  width: 84,
  height: 76,
  defaultProps: { keyPressed: false },
  propertySchema: [{ key: 'keyPressed', label: 'Remote Key Pressed', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'VS1838B 38kHz IR Receiver + Remote Control',
    partNumber: 'VS1838B-KIT',
    valueLabel: '38kHz NEC IR',
    category: 'Communication',
    approxCostUsd: 1.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `ir_pu_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.out, resistance: 10000, pinAId: 'vcc', pinBId: 'out' },
    { kind: 'resistor', id: `ir_sig_${instance.instanceId}`, nodeA: pinNetMap.out, nodeB: pinNetMap.gnd, resistance: instance.props.keyPressed ? 50 : 1e8, pinAId: 'out', pinBId: 'gnd' },
  ],
  getLiveReading: (_r, props) => ({ label: props.keyPressed ? 'IR RX ACTIVE' : 'IR IDLE (HIGH)', status: 'normal' }),
  renderSvg: () => (
    <g>
      {[20, 42, 64].map((x) => (
        <line key={x} x1={x} y1={52} x2={x} y2={76} stroke="#fb923c" strokeWidth={2.5} />
      ))}
      <rect x={22} y={12} width={40} height={40} rx={5} fill="#18181b" stroke="#0f172a" strokeWidth={2.2} />
      <circle cx={42} cy={32} r={11} fill="#334155" stroke="#0f172a" strokeWidth={1.6} />
      <text x={42} y={48} textAnchor="middle" fill="#fb923c" fontSize={6} fontWeight={800}>38kHz</text>
    </g>
  ),
};
