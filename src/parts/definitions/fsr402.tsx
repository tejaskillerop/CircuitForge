import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

const PINS = buildSingleRowPins(
  [
    { id: 'a', name: 'Terminal A', shortLabel: 'A', type: 'passive', optional: false },
    { id: 'b', name: 'Terminal B', shortLabel: 'B', type: 'passive', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 94, startOffset: 28, pitch: 24 }
);

function forceToOhms(forceGrams: number): number {
  const f = Math.max(0, Math.min(1000, forceGrams));
  if (f <= 5) return 1_000_000;
  return Math.round(Math.max(180, 120_000 / Math.pow(f / 10, 1.35)));
}

export const fsr402Part: PartDefinition<{ forceGrams: number }> = {
  id: 'fsr-402',
  name: 'FSR 402 Force Sensor',
  category: 'input',
  subcategory: 'Force, Bio & Current',
  modelQuality: 'full',
  datasheetUrl: 'https://cdn-learn.adafruit.com/assets/assets/000/049/101/original/FSR_402_Datasheet.pdf',
  description: 'Interlink 0.5" circular Force-Sensitive Resistor (`>1MΩ` untouched down to `~180Ω` pressed).',
  pinoutNote: 'Datasheet Ref: Interlink FSR 402 (2 passive pins: a, b). Real force-dependent resistor solved in MNA!',
  tags: ['fsr', 'fsr402', 'force', 'pressure', 'weight', 'resistor'],
  width: 80,
  height: 94,
  defaultProps: { forceGrams: 250 },
  propertySchema: [{ key: 'forceGrams', label: 'Applied Force (grams)', type: 'number', min: 0, max: 1000, step: 10 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Interlink FSR 402 Circular Force Sensor', partNumber: 'FSR-402', valueLabel: '0.1–10N Variable R', category: 'Sensors', approxCostUsd: 6.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `fsr_${instance.instanceId}`, nodeA: pinNetMap.a, nodeB: pinNetMap.b, resistance: forceToOhms(Number(instance.props.forceGrams ?? 250)), pinAId: 'a', pinBId: 'b' },
  ],
  getLiveReading: (_, props) => {
    const r = forceToOhms(Number(props.forceGrams ?? 250));
    return { label: `${props.forceGrams}g (${r >= 1000 ? (r / 1000).toFixed(1) + 'kΩ' : r + 'Ω'})` };
  },
  renderSvg: ({ instance }) => {
    const r = forceToOhms(Number(instance.props.forceGrams ?? 250));
    return (
      <g>
        <circle cx={40} cy={30} r={24} fill="#18181b" stroke="#090d16" strokeWidth={2.4} />
        <circle cx={40} cy={30} r={17} fill="#334155" stroke="#fb923c" strokeWidth={1.2} />
        <rect x={30} y={52} width={20} height={36} fill="#334155" stroke="#090d16" strokeWidth={1.8} />
        <text x={40} y={32} textAnchor="middle" fill="#f8fafc" fontSize={7.2} fontWeight={800} fontFamily="JetBrains Mono, monospace">FSR402</text>
        <text x={40} y={74} textAnchor="middle" fill="#fb923c" fontSize={6} fontWeight={700} fontFamily="JetBrains Mono, monospace">
          {r >= 1000 ? `${Math.round(r / 1000)}kΩ` : `${r}Ω`}
        </text>
      </g>
    );
  },
};
