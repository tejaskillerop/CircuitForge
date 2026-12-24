import { Diagnostic, PartDefinition } from '../types';
import { formatCurrent, formatPower } from '@/engine/mnaSolver';

/**
 * Datasheet Reference: IEC 60062 / EIA-RS-279 Axial 4-Band Resistor Color Code (CFR-25 Series)
 * - Pins: 2 non-polarized axial leads ('a', 'b')
 * - Color Bands: Band 1 (1st sig digit), Band 2 (2nd sig digit), Band 3 (Multiplier 10^-1..10^7), Band 4 (Tolerance: Gold 5%, Brown 1%, Red 2%, Silver 10%)
 */
export interface ResistorProps extends Record<string, unknown> {
  resistance: number;
  powerRating: number;
  tolerancePct?: number;
}

export const RESISTOR_DIGIT_COLORS: string[] = [
  '#111827', // 0 Black
  '#7c3f1d', // 1 Brown
  '#dc2626', // 2 Red
  '#f97316', // 3 Orange
  '#eab308', // 4 Yellow
  '#16a34a', // 5 Green
  '#2563eb', // 6 Blue
  '#7c3aed', // 7 Violet
  '#64748b', // 8 Gray
  '#f1f5f9', // 9 White
];

const TOLERANCE_COLOR_MAP: Record<number, string> = {
  1: '#7c3f1d', // Brown +/-1%
  2: '#dc2626', // Red +/-2%
  5: '#eab308', // Gold +/-5%
  10: '#cbd5e1', // Silver +/-10%
};

/** Computes the 4 IEC 60062 color bands [d1, d2, multiplier, tolerance] for any resistor value. */
export function getResistorColorBands(
  ohms: number,
  tolerancePct = 5
): [string, string, string, string] {
  const safe = Math.max(1, ohms);
  const tolColor = TOLERANCE_COLOR_MAP[tolerancePct] ?? '#eab308';

  if (safe < 10) {
    // Values 1.0..9.9 ohms use Gold (x0.1) multiplier band
    const scaled = Math.round(safe * 10);
    const d1 = Math.min(9, Math.max(1, Math.floor(scaled / 10)));
    const d2 = scaled % 10;
    return [RESISTOR_DIGIT_COLORS[d1], RESISTOR_DIGIT_COLORS[d2], '#eab308', tolColor];
  }

  const rounded = Math.round(safe);
  const str = String(rounded);
  const d1 = Number(str[0] ?? 1);
  const d2 = Number(str[1] ?? 0);
  const multIdx = Math.max(0, Math.min(7, str.length - 2));
  return [
    RESISTOR_DIGIT_COLORS[d1],
    RESISTOR_DIGIT_COLORS[d2],
    RESISTOR_DIGIT_COLORS[multIdx],
    tolColor,
  ];
}

export function formatResistanceLabel(ohms: number): string {
  if (ohms >= 1_000_000) return `${(ohms / 1_000_000).toFixed(1).replace(/\.0$/, '')}MΩ`;
  if (ohms >= 1000) return `${(ohms / 1000).toFixed(1).replace(/\.0$/, '')}kΩ`;
  return `${ohms}Ω`;
}

export const resistorPart: PartDefinition<ResistorProps> = {
  id: 'resistor',
  name: 'Resistor',
  category: 'passive',
  description: 'Limits current flow and divides voltage following Ohm’s law (V = I·R).',
  pinoutNote:
    'Datasheet Ref: IEC 60062 / CFR-25 axial resistor (non-polarized terminals A & B). Color bands update live from Resistance and Tolerance.',
  tags: ['passive', 'ohm', 'current limiter', 'resistor'],
  width: 100,
  height: 40,
  defaultProps: {
    resistance: 330,
    powerRating: 0.25,
    tolerancePct: 5,
  },
  propertySchema: [
    {
      key: 'resistance',
      label: 'Resistance',
      type: 'number',
      unit: 'Ω',
      min: 1,
      max: 10_000_000,
      step: 10,
    },
    {
      key: 'tolerancePct',
      label: 'Tolerance Band',
      type: 'select',
      options: [
        { label: '±5% (Gold Band)', value: 5 },
        { label: '±1% (Brown Band)', value: 1 },
        { label: '±2% (Red Band)', value: 2 },
        { label: '±10% (Silver Band)', value: 10 },
      ],
    },
    {
      key: 'powerRating',
      label: 'Power Rating',
      type: 'select',
      options: [
        { label: '1/8 W (0.125W)', value: 0.125 },
        { label: '1/4 W (0.25W Standard)', value: 0.25 },
        { label: '1/2 W (0.5W)', value: 0.5 },
        { label: '1 W', value: 1 },
        { label: '2 W', value: 2 },
      ],
    },
  ],
  pins: [
    { id: 'a', name: 'Terminal A', shortLabel: 'A', x: 0, y: 20, side: 'left', electricalType: 'passive' },
    { id: 'b', name: 'Terminal B', shortLabel: 'B', x: 100, y: 20, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: (props) => ({
    partName: `Resistor ${formatResistanceLabel(Number(props.resistance ?? 330))} (${props.powerRating ?? 0.25}W ±${props.tolerancePct ?? 5}%)`,
    partNumber: `CFR-25JB-${formatResistanceLabel(Number(props.resistance ?? 330))}`,
    valueLabel: `${formatResistanceLabel(Number(props.resistance ?? 330))} ±${props.tolerancePct ?? 5}%`,
    category: 'Passive',
    approxCostUsd: 0.05,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    {
      kind: 'resistor',
      id: `r_${instance.instanceId}`,
      nodeA: pinNetMap.a,
      nodeB: pinNetMap.b,
      resistance: Math.max(1, Number(instance.props.resistance ?? 330)),
      pinAId: 'a',
      pinBId: 'b',
    },
  ],
  getLiveReading: (runtime, props) => {
    const current = Math.abs(runtime.pinCurrents.a ?? 0);
    const power = runtime.powerWatts;
    const rated = Number(props.powerRating ?? 0.25);
    return {
      label: `${formatResistanceLabel(Number(props.resistance ?? 330))} • ${formatCurrent(current)} (${formatPower(power)})`,
      status: power > rated ? 'danger' : power > rated * 0.8 ? 'warning' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const rated = Number(instance.props.powerRating ?? 0.25);
      if (runtime.powerWatts > rated) {
        diagnostics.push({
          id: `res_overpower_${instance.instanceId}`,
          severity: 'error',
          title: 'Resistor Overheating!',
          message: `This ${formatResistanceLabel(Number(instance.props.resistance))} resistor is dissipating ${formatPower(runtime.powerWatts)}, exceeding its ${rated}W rating.`,
          fixHint: 'Use a higher resistance value or upgrade to a higher wattage resistor (e.g. 0.5W or 1W).',
          partInstanceIds: [instance.instanceId],
          pinRefs: [
            { partInstanceId: instance.instanceId, pinId: 'a' },
            { partInstanceId: instance.instanceId, pinId: 'b' },
          ],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance, runtime, isRunning }) => {
    const ohms = Number(instance.props.resistance ?? 330);
    const tol = Number(instance.props.tolerancePct ?? 5);
    const [b1, b2, b3, bTol] = getResistorColorBands(ohms, tol);
    const rated = Number(instance.props.powerRating ?? 0.25);
    const hot = isRunning && runtime.powerWatts > rated;

    return (
      <g>
        <defs>
          <pattern id={`resGrain-${instance.instanceId}`} width="4" height="4" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.5" fill="rgba(0,0,0,0.12)" />
          </pattern>
        </defs>
        {/* Solid Wire Leads */}
        <line x1="0" y1="20" x2="20" y2="20" stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
        <line x1="0" y1="20" x2="20" y2="20" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="80" y1="20" x2="100" y2="20" stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
        <line x1="80" y1="20" x2="100" y2="20" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />

        {/* Flat Vector Dog-Bone Body (Matte Ceramic Slate/Sand + Warm Thermal Fault) */}
        <path
          d="M 19 8 L 31 8 L 35 11 L 65 11 L 69 8 L 81 8 L 81 32 L 69 32 L 65 29 L 35 29 L 31 32 L 19 32 Z"
          fill={hot ? '#f97316' : '#cfc0a6'}
          stroke="#0b0e14"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M 19 8 L 31 8 L 35 11 L 65 11 L 69 8 L 81 8 L 81 32 L 69 32 L 65 29 L 35 29 L 31 32 L 19 32 Z"
          fill={`url(#resGrain-${instance.instanceId})`}
        />

        {/* End Cap Crimps */}
        <rect x="20" y="9" width="4.5" height="22" fill="#475569" stroke="#0b0e14" strokeWidth="1" />
        <rect x="75.5" y="9" width="4.5" height="22" fill="#475569" stroke="#0b0e14" strokeWidth="1" />

        {/* Live Color Code Bands + Tolerance Band */}
        <rect x="29" y="10" width="5.5" height="20" fill={b1} stroke="#0b0e14" strokeWidth="1.2" />
        <rect x="39" y="11" width="5.5" height="18" fill={b2} stroke="#0b0e14" strokeWidth="1.2" />
        <rect x="49" y="11" width="5.5" height="18" fill={b3} stroke="#0b0e14" strokeWidth="1.2" />
        <rect x="64" y="10" width="5.5" height="20" fill={bTol} stroke="#0b0e14" strokeWidth="1.2" />

        {/* Micro Value Stamp */}
        <text x="50" y="6" textAnchor="middle" fill="#cbd5e1" fontSize="6.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          {formatResistanceLabel(ohms)} ±{tol}%
        </text>
      </g>
    );
  },
};
