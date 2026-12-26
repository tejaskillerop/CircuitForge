import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'r1', name: 'Row 1 (Keys 1, 2, 3)', shortLabel: 'R1', type: 'digital' },
    { id: 'r2', name: 'Row 2 (Keys 4, 5, 6)', shortLabel: 'R2', type: 'digital' },
    { id: 'r3', name: 'Row 3 (Keys 7, 8, 9)', shortLabel: 'R3', type: 'digital' },
    { id: 'r4', name: 'Row 4 (Keys *, 0, #)', shortLabel: 'R4', type: 'digital' },
    { id: 'c1', name: 'Col 1 (Keys 1, 4, 7, *)', shortLabel: 'C1', type: 'digital' },
    { id: 'c2', name: 'Col 2 (Keys 2, 5, 8, 0)', shortLabel: 'C2', type: 'digital' },
    { id: 'c3', name: 'Col 3 (Keys 3, 6, 9, #)', shortLabel: 'C3', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 108, startOffset: 18, pitch: 18 }
);

const KEY_MAP: Record<string, [string, string]> = {
  '1': ['r1', 'c1'], '2': ['r1', 'c2'], '3': ['r1', 'c3'],
  '4': ['r2', 'c1'], '5': ['r2', 'c2'], '6': ['r2', 'c3'],
  '7': ['r3', 'c1'], '8': ['r3', 'c2'], '9': ['r3', 'c3'],
  '*': ['r4', 'c1'], '0': ['r4', 'c2'], '#': ['r4', 'c3'],
};

export const keypad3x4Part: PartDefinition<{ pressedKey: string }> = {
  id: 'keypad-3x4',
  name: '3×4 Phone Matrix Keypad (12-Key)',
  category: 'input',
  subcategory: 'Switches & Keypads',
  modelQuality: 'full',
  datasheetUrl: 'https://phippselectronics.com/how-to-use-a-3x4-keypad-with-arduino/',
  description: '7-pin 12-button membrane matrix keypad (R1..R4, C1..C3). Selected button closes real contact in MNA!',
  pinoutNote: 'Datasheet Ref: Standard 3×4 Matrix (R1..R4, C1..C3). Wire to 7 GPIO pins.',
  tags: ['keypad', '3x4', 'matrix', 'buttons', 'pin-pad', 'lock', 'input'],
  width: 144,
  height: 108,
  defaultProps: { pressedKey: '5' },
  propertySchema: [
    {
      key: 'pressedKey',
      label: 'Simulated Key Held',
      type: 'select',
      options: [
        { label: 'None (Released)', value: '' },
        ...Object.keys(KEY_MAP).map((k) => ({ label: `Key [ ${k} ]`, value: k })),
      ],
    },
  ],
  pins: PINS,
  bomSpec: () => ({ partName: '3x4 Membrane Numeric Matrix Keypad', partNumber: 'COM-14881', valueLabel: '12-Key 7-Pin FFC', category: 'Inputs', approxCostUsd: 3.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const k = String(instance.props.pressedKey ?? '5');
    const pair = KEY_MAP[k];
    if (!pair) return [];
    const [rPin, cPin] = pair;
    if (!pinNetMap[rPin] || !pinNetMap[cPin]) return [];
    return [{ kind: 'resistor', id: `kp3x4_${instance.instanceId}`, nodeA: pinNetMap[rPin], nodeB: pinNetMap[cPin], resistance: 0.8, pinAId: rPin, pinBId: cPin }];
  },
  checkerRules: [],
  getLiveReading: (_r, props) => ({ label: props.pressedKey ? `Key [ ${props.pressedKey} ] Held` : 'All Released' }),
  renderSvg: ({ instance, isRunning }) => (
    <IllustratedModuleBody width={144} height={108} title="KEYPAD 3x4" subtitle={instance.props.pressedKey ? `Held: [${instance.props.pressedKey}]` : 'Idle 12-Key'} pcbColor="#1e293b" chipLabel="123-456" isRunning={isRunning} />
  ),
};
