import { MnaElement, PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

const ANODES: SimplePinSpec[] = Array.from({ length: 10 }, (_, i) => ({
  id: `a${i + 1}`,
  name: `Segment ${i + 1} Anode (+)`,
  shortLabel: `A${i + 1}`,
  type: 'passive',
  requiresSeriesResistor: true,
}));
const CATHODES: SimplePinSpec[] = Array.from({ length: 10 }, (_, i) => ({
  id: `k${i + 1}`,
  name: `Segment ${i + 1} Cathode (-)`,
  shortLabel: `K${i + 1}`,
  type: 'passive',
}));

const W = 74;
const H = 176;
const PINS = buildDualRowPins(ANODES, CATHODES, W, 16, 16, 5.5, 20);

export const barGraphLedPart: PartDefinition<Record<string, never>> = {
  id: 'bar-graph-led',
  name: '10-Segment LED Bar Graph',
  category: 'output',
  subcategory: 'Displays & Readouts',
  modelQuality: 'full',
  datasheetUrl: 'https://www.kingbrightusa.com/images/catalog/SPEC/DC10GWA.pdf',
  description: '20-pin DIP 10-segment color LED bar array (6 green, 2 yellow, 2 red). Use external resistors!',
  pinoutNote: 'Datasheet Ref: Kingbright DC10GWA / 20-Pin DIP (a1–a10 left anodes, k1–k10 right cathodes). Full diode array model.',
  tags: ['bar graph', '10-segment', 'led', 'dip-20', 'meter'],
  width: W,
  height: H,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: '10-Segment LED Bar Graph Array (DIP-20)', partNumber: 'DC10GWA', valueLabel: 'Vf ≈ 2.0V • 10 Bars', category: 'Optoelectronics', approxCostUsd: 0.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const els: MnaElement[] = [];
    for (let i = 1; i <= 10; i++) {
      const a = pinNetMap[`a${i}`];
      const k = pinNetMap[`k${i}`];
      if (a && k) {
        els.push({ kind: 'diode', id: `bg_${instance.instanceId}_${i}`, anodeNode: a, cathodeNode: k, forwardVoltage: 2.0, onResistance: 12, anodePinId: `a${i}`, cathodePinId: `k${i}` });
      }
    }
    return els;
  },
  renderSvg: ({ isRunning, runtime }) => (
    <g>
      <rect x={10} y={6} width={54} height={164} rx={4} fill="#1e2430" stroke="#090d16" strokeWidth={2.4} />
      {Array.from({ length: 10 }).map((_, i) => {
        const curMa = Math.abs((runtime.pinCurrents[`a${i + 1}`] ?? 0) * 1000);
        const lit = isRunning && curMa > 1;
        const baseCol = i < 6 ? '#22c55e' : i < 8 ? '#eab308' : '#ef4444';
        return (
          <rect
            key={i}
            x={18}
            y={12 + i * 16}
            width={38}
            height={9}
            rx={2}
            fill={lit ? baseCol : '#334155'}
            stroke="#090d16"
            strokeWidth={1.2}
          />
        );
      })}
    </g>
  ),
};
