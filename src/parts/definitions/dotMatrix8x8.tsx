import { PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = Array.from({ length: 8 }, (_, i) => ({
  id: `R${i + 1}`,
  name: `Row ${i + 1} Anode`,
  shortLabel: `R${i + 1}`,
  type: 'passive',
}));

const RIGHT: SimplePinSpec[] = Array.from({ length: 8 }, (_, i) => ({
  id: `C${i + 1}`,
  name: `Column ${i + 1} Cathode`,
  shortLabel: `C${i + 1}`,
  type: 'passive',
}));

const WIDTH = 148;
const HEIGHT = 160;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 20, 17, 5.5, 25);

export const dotMatrix8x8Part: PartDefinition = {
  id: 'dot-matrix-8x8',
  name: '8×8 LED Dot Matrix',
  category: 'output',
  description: '64-LED multiplexed 8×8 dot matrix display (16 pins: Row 1–8, Col 1–8).',
  pinoutNote: '1088AS 16-pin 8×8 red LED matrix (R1–R8 row anodes, C1–C8 column cathodes). Simplified model.',
  tags: ['dot matrix', '8x8', '1088as', 'led', 'display'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: '8×8 Red LED Dot Matrix (1088AS)',
    partNumber: '1088AS',
    valueLabel: '16-Pin Multiplexed',
    category: 'LEDs & Displays',
    approxCostUsd: 1.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'diode', id: `dm_${instance.instanceId}`, anodeNode: pinNetMap.R1, cathodeNode: pinNetMap.C1, forwardVoltage: 2.0, onResistance: 20, anodePinId: 'R1', cathodePinId: 'C1' },
  ],
  getLiveReading: () => ({ label: '8×8 Matrix (Sim)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <g>
      <rect x={14} y={10} width={WIDTH - 28} height={HEIGHT - 20} rx={6} fill="#18181b" stroke="#0f172a" strokeWidth={2.4} />
      {Array.from({ length: 64 }, (_, i) => {
        const r = Math.floor(i / 8);
        const c = i % 8;
        const lit = isRunning && ((r + c) % 3 === 0);
        return <circle key={i} cx={29 + c * 12.8} cy={25 + r * 14.5} r={3.6} fill={lit ? '#ef4444' : '#334155'} />;
      })}
    </g>
  ),
};
