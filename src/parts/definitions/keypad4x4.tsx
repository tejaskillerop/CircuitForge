import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

export interface KeypadProps extends Record<string, unknown> {
  pressedKey: string;
}

const KEYS = [
  ['1', '2', '3', 'A'],
  ['4', '5', '6', 'B'],
  ['7', '8', '9', 'C'],
  ['*', '0', '#', 'D'],
];

const PINS = buildSingleRowPins(
  [
    { id: 'R1', name: 'Row 1', shortLabel: 'R1', type: 'passive' },
    { id: 'R2', name: 'Row 2', shortLabel: 'R2', type: 'passive' },
    { id: 'R3', name: 'Row 3', shortLabel: 'R3', type: 'passive' },
    { id: 'R4', name: 'Row 4', shortLabel: 'R4', type: 'passive' },
    { id: 'C1', name: 'Col 1', shortLabel: 'C1', type: 'passive' },
    { id: 'C2', name: 'Col 2', shortLabel: 'C2', type: 'passive' },
    { id: 'C3', name: 'Col 3', shortLabel: 'C3', type: 'passive' },
    { id: 'C4', name: 'Col 4', shortLabel: 'C4', type: 'passive' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 132, startOffset: 16, pitch: 15 }
);

export const keypad4x4Part: PartDefinition<KeypadProps> = {
  id: 'keypad-4x4',
  name: '4×4 Matrix Keypad',
  category: 'input',
  description: '16-key membrane matrix keypad (8 pins: R1–R4, C1–C4). Select a held key in properties.',
  pinoutNote: '8-pin 4×4 matrix keypad: Pins 1–4 = Rows R1–R4, Pins 5–8 = Columns C1–C4.',
  tags: ['keypad', '4x4', 'matrix', 'buttons', 'input'],
  width: 138,
  height: 132,
  defaultProps: { pressedKey: 'none' },
  propertySchema: [
    {
      key: 'pressedKey',
      label: 'Pressed Key',
      type: 'select',
      options: [{ label: 'None', value: 'none' }, ...KEYS.flat().map((k) => ({ label: `Key ${k}`, value: k }))],
    },
  ],
  pins: PINS,
  bomSpec: () => ({
    partName: '4×4 Membrane Matrix Keypad (16-Key)',
    partNumber: 'KEYPAD-4X4-MEM',
    valueLabel: '8-Pin R1–R4 / C1–C4',
    category: 'Switches & Inputs',
    approxCostUsd: 1.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const key = String(instance.props.pressedKey ?? 'none');
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (KEYS[r][c] === key) {
          return [{ kind: 'resistor', id: `kp_${instance.instanceId}`, nodeA: pinNetMap[`R${r + 1}`], nodeB: pinNetMap[`C${c + 1}`], resistance: 1.0, pinAId: `R${r + 1}`, pinBId: `C${c + 1}` }];
        }
      }
    }
    return [];
  },
  getLiveReading: (_r, props) => ({
    label: props.pressedKey && props.pressedKey !== 'none' ? `Key [${props.pressedKey}]` : 'Idle',
    status: 'normal',
  }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={12} y={8} width={114} height={110} rx={7} fill="#1e2430" stroke="#0f172a" strokeWidth={2.2} />
      {KEYS.map((row, r) =>
        row.map((k, c) => {
          const active = instance.props.pressedKey === k;
          const isOp = c === 3 || k === '*' || k === '#';
          return (
            <g key={k}>
              <rect x={20 + c * 25} y={16 + r * 24} width={20} height={19} rx={3} fill={active ? '#fb923c' : isOp ? '#dc2626' : '#2563eb'} stroke="#0f172a" strokeWidth={1.3} />
              <text x={30 + c * 25} y={29 + r * 24} textAnchor="middle" fill="#fff" fontSize={8.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">{k}</text>
            </g>
          );
        })
      )}
    </g>
  ),
};
