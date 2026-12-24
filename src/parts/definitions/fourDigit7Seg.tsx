import { PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

const TOP_DIGITS: SimplePinSpec[] = [
  { id: 'D1', name: 'Pin 12: Digit 1 Common', shortLabel: 'D1', type: 'digital' },
  { id: 'A', name: 'Pin 11: Segment A', shortLabel: 'A', type: 'passive', requiresSeriesResistor: true },
  { id: 'F', name: 'Pin 10: Segment F', shortLabel: 'F', type: 'passive', requiresSeriesResistor: true },
  { id: 'D2', name: 'Pin 9: Digit 2 Common', shortLabel: 'D2', type: 'digital' },
  { id: 'D3', name: 'Pin 8: Digit 3 Common', shortLabel: 'D3', type: 'digital' },
  { id: 'B', name: 'Pin 7: Segment B', shortLabel: 'B', type: 'passive', requiresSeriesResistor: true },
];

const BOT_SEGS: SimplePinSpec[] = [
  { id: 'E', name: 'Pin 1: Segment E', shortLabel: 'E', type: 'passive', requiresSeriesResistor: true },
  { id: 'D', name: 'Pin 2: Segment D', shortLabel: 'D', type: 'passive', requiresSeriesResistor: true },
  { id: 'DP', name: 'Pin 3: Decimal Point', shortLabel: 'DP', type: 'passive', requiresSeriesResistor: true },
  { id: 'C', name: 'Pin 4: Segment C', shortLabel: 'C', type: 'passive', requiresSeriesResistor: true },
  { id: 'G', name: 'Pin 5: Segment G', shortLabel: 'G', type: 'passive', requiresSeriesResistor: true },
  { id: 'D4', name: 'Pin 6: Digit 4 Common', shortLabel: 'D4', type: 'digital' },
];

const WIDTH = 152;
const HEIGHT = 128;
const PINS = buildDualRowPins(TOP_DIGITS, BOT_SEGS, WIDTH, 20, 18, 5.5, 25);

export const fourDigit7SegPart: PartDefinition = {
  id: 'four-digit-7seg',
  name: '4-Digit 7-Segment (3461AS)',
  category: 'output',
  description: 'Multiplexed 12-pin common-cathode 4-digit 7-segment display (88:88).',
  pinoutNote: '3461AS 12-pin common-cathode datasheet: D1..D4 select digits; A..G + DP drive segments through current-limiting resistors. Simplified model.',
  tags: ['7-segment', '4-digit', '3461as', 'display', 'multiplex'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: '4-Digit 7-Segment Display (Common Cathode)',
    partNumber: '3461AS-1',
    valueLabel: '12-Pin Multiplexed Red',
    category: 'LEDs & Displays',
    approxCostUsd: 1.2,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'diode', id: `seg4_a_${instance.instanceId}`, anodeNode: pinNetMap.A, cathodeNode: pinNetMap.D1, forwardVoltage: 2.0, onResistance: 18, anodePinId: 'A', cathodePinId: 'D1' },
  ],
  getLiveReading: () => ({ label: '4-Digit Mux (Sim Model)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <g>
      <rect x={14} y={10} width={WIDTH - 28} height={HEIGHT - 20} rx={6} fill="#18181b" stroke="#0f172a" strokeWidth={2.4} />
      <text x={WIDTH / 2} y={70} textAnchor="middle" fill={isRunning ? '#ef4444' : '#334155'} fontSize={24} fontWeight={800} fontFamily="JetBrains Mono, monospace">88:88</text>
      <text x={WIDTH / 2} y={HEIGHT - 16} textAnchor="middle" fill="#94a3b8" fontSize={6.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">3461AS 4-DIG</text>
    </g>
  ),
};
