import { Diagnostic, PartDefinition } from '../types';
import { formatCurrent, formatPower } from '@/engine/mnaSolver';

/**
 * Datasheet Reference: IEC 60062 / EIA-RS-279 Axial Resistor Color Code (4-Band CFR-25 & 5-Band MFR-25)
 * - Pins: 2 non-polarized axial leads ('a', 'b')
 * - 4-Band: [Digit 1] [Digit 2] [Multiplier] [Tolerance] (e.g. 10Ω -> Brown, Black, Black, Gold; 330Ω -> Orange, Orange, Brown, Gold)
 * - 5-Band: [Digit 1] [Digit 2] [Digit 3] [Multiplier] [Tolerance] (e.g. 4.7kΩ 1% -> Yellow, Violet, Black, Brown, Brown)
 */
export interface ResistorProps extends Record<string, unknown> {
  resistance: number;
  powerRating: number;
  tolerancePct?: number;
  bandCount?: 4 | 5;
}

export interface ResistorColorSpec {
  name: string;
  hex: string;
  digit?: number;
  multiplier?: number;
  tolerance?: string;
}

export const RESISTOR_DIGIT_SPECS: ResistorColorSpec[] = [
  { name: 'Black', hex: '#111827', digit: 0, multiplier: 1 },
  { name: 'Brown', hex: '#7c3f1d', digit: 1, multiplier: 10, tolerance: '±1%' },
  { name: 'Red', hex: '#dc2626', digit: 2, multiplier: 100, tolerance: '±2%' },
  { name: 'Orange', hex: '#f97316', digit: 3, multiplier: 1000 },
  { name: 'Yellow', hex: '#eab308', digit: 4, multiplier: 10_000 },
  { name: 'Green', hex: '#16a34a', digit: 5, multiplier: 100_000, tolerance: '±0.5%' },
  { name: 'Blue', hex: '#2563eb', digit: 6, multiplier: 1_000_000, tolerance: '±0.25%' },
  { name: 'Violet', hex: '#7c3aed', digit: 7, multiplier: 10_000_000, tolerance: '±0.1%' },
  { name: 'Grey', hex: '#64748b', digit: 8, multiplier: 100_000_000 },
  { name: 'White', hex: '#f1f5f9', digit: 9, multiplier: 1_000_000_000 },
];

export const RESISTOR_DIGIT_COLORS: string[] = RESISTOR_DIGIT_SPECS.map((s) => s.hex);

export const GOLD_BAND: ResistorColorSpec = {
  name: 'Gold',
  hex: '#eab308',
  multiplier: 0.1,
  tolerance: '±5%',
};

export const SILVER_BAND: ResistorColorSpec = {
  name: 'Silver',
  hex: '#cbd5e1',
  multiplier: 0.01,
  tolerance: '±10%',
};

const TOLERANCE_SPEC_MAP: Record<number, ResistorColorSpec> = {
  0.1: RESISTOR_DIGIT_SPECS[7], // Violet ±0.1%
  0.25: RESISTOR_DIGIT_SPECS[6], // Blue ±0.25%
  0.5: RESISTOR_DIGIT_SPECS[5], // Green ±0.5%
  1: RESISTOR_DIGIT_SPECS[1], // Brown ±1%
  2: RESISTOR_DIGIT_SPECS[2], // Red ±2%
  5: GOLD_BAND, // Gold ±5%
  10: SILVER_BAND, // Silver ±10%
};

export const E12_VALUES: number[] = [
  1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2,
];

export const E24_VALUES: number[] = [
  1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0,
  3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1,
];

export interface ResistorBandDetail {
  role: string;
  colorName: string;
  hex: string;
  meaning: string;
}

function formatMultText(mult: number): string {
  if (mult === 0.01) return '×0.01 Ω';
  if (mult === 0.1) return '×0.1 Ω';
  if (mult >= 1_000_000_000) return `×${mult / 1_000_000_000}G Ω`;
  if (mult >= 1_000_000) return `×${mult / 1_000_000}M Ω`;
  if (mult >= 1000) return `×${mult / 1000}k Ω`;
  return `×${mult} Ω`;
}

function encodeMultiplierBand(exponent: number): ResistorColorSpec {
  if (exponent === -2) return SILVER_BAND;
  if (exponent === -1) return GOLD_BAND;
  const clamped = Math.max(0, Math.min(9, exponent));
  return RESISTOR_DIGIT_SPECS[clamped];
}

/**
 * Computes full IEC 60062 band details (4-band or 5-band) including color names, hex, and meanings.
 */
export function getResistorBandDetails(
  ohms: number,
  tolerancePct = 5,
  bandCount: 4 | 5 = 4
): ResistorBandDetail[] {
  const safe = Math.max(0.1, Number.isFinite(ohms) ? ohms : 330);
  const tolSpec = TOLERANCE_SPEC_MAP[tolerancePct] ?? GOLD_BAND;
  const tolDetail: ResistorBandDetail = {
    role: 'Tolerance',
    colorName: tolSpec.name,
    hex: tolSpec.hex,
    meaning: `±${tolerancePct}%`,
  };

  if (bandCount === 5) {
    // Normalize to 3 significant digits [100..999] * 10^exp
    let exp = Math.floor(Math.log10(safe)) - 2;
    let sig = Math.round(safe / Math.pow(10, exp));
    while (sig >= 1000) {
      sig = Math.round(sig / 10);
      exp += 1;
    }
    while (sig < 100 && exp > -2) {
      sig *= 10;
      exp -= 1;
    }
    const d1 = Math.min(9, Math.max(0, Math.floor(sig / 100)));
    const d2 = Math.min(9, Math.max(0, Math.floor((sig % 100) / 10)));
    const d3 = Math.min(9, Math.max(0, sig % 10));
    const mult = encodeMultiplierBand(exp);

    return [
      { role: '1st Digit', colorName: RESISTOR_DIGIT_SPECS[d1].name, hex: RESISTOR_DIGIT_SPECS[d1].hex, meaning: String(d1) },
      { role: '2nd Digit', colorName: RESISTOR_DIGIT_SPECS[d2].name, hex: RESISTOR_DIGIT_SPECS[d2].hex, meaning: String(d2) },
      { role: '3rd Digit', colorName: RESISTOR_DIGIT_SPECS[d3].name, hex: RESISTOR_DIGIT_SPECS[d3].hex, meaning: String(d3) },
      { role: 'Multiplier', colorName: mult.name, hex: mult.hex, meaning: formatMultText(mult.multiplier ?? 1) },
      tolDetail,
    ];
  }

  // 4-band: normalize to 2 significant digits [10..99] * 10^exp
  let exp = Math.floor(Math.log10(safe)) - 1;
  let sig = Math.round(safe / Math.pow(10, exp));
  while (sig >= 100) {
    sig = Math.round(sig / 10);
    exp += 1;
  }
  while (sig < 10 && exp > -2) {
    sig *= 10;
    exp -= 1;
  }
  const d1 = Math.min(9, Math.max(0, Math.floor(sig / 10)));
  const d2 = Math.min(9, Math.max(0, sig % 10));
  const mult = encodeMultiplierBand(exp);

  return [
    { role: '1st Digit', colorName: RESISTOR_DIGIT_SPECS[d1].name, hex: RESISTOR_DIGIT_SPECS[d1].hex, meaning: String(d1) },
    { role: '2nd Digit', colorName: RESISTOR_DIGIT_SPECS[d2].name, hex: RESISTOR_DIGIT_SPECS[d2].hex, meaning: String(d2) },
    { role: 'Multiplier', colorName: mult.name, hex: mult.hex, meaning: formatMultText(mult.multiplier ?? 1) },
    tolDetail,
  ];
}

/** Computes the IEC 60062 color band hex codes (length 4 for 4-band, length 5 for 5-band). */
export function getResistorColorBands(
  ohms: number,
  tolerancePct = 5,
  bandCount: 4 | 5 = 4
): string[] {
  return getResistorBandDetails(ohms, tolerancePct, bandCount).map((b) => b.hex);
}

/**
 * Parses human notation like "330", "4.7k", "4k7", "2M2", "2.2M", "4R7", "10 ohm", "100Ω".
 */
export function parseResistanceNotation(raw: string): number | null {
  const cleaned = raw.trim().replace(/Ω|ohms?|ohm/gi, '').replace(/\s+/g, '');
  if (!cleaned) return null;

  // RKM inline decimal format e.g. "2M2", "4k7", "4K7", "4R7"
  const rkmMatch = /^(\d+)([RrKkMmGg])(\d*)$/.exec(cleaned);
  if (rkmMatch) {
    const whole = rkmMatch[1];
    const letter = rkmMatch[2].toUpperCase();
    const frac = rkmMatch[3];
    const base = Number(frac ? `${whole}.${frac}` : whole);
    if (!Number.isFinite(base)) return null;
    const scale = letter === 'K' ? 1_000 : letter === 'M' ? 1_000_000 : letter === 'G' ? 1_000_000_000 : 1;
    const out = Number((base * scale).toPrecision(6));
    return out > 0 ? out : null;
  }

  // Standard decimal + optional SI suffix e.g. "4.7k", "330", "2.2M"
  const stdMatch = /^(\d+(?:\.\d+)?|\.\d+)([KkMmGg])?$/.exec(cleaned);
  if (!stdMatch) return null;
  const num = Number(stdMatch[1]);
  if (!Number.isFinite(num) || num <= 0) return null;
  const suf = (stdMatch[2] ?? '').toUpperCase();
  const scale = suf === 'K' ? 1_000 : suf === 'M' ? 1_000_000 : suf === 'G' ? 1_000_000_000 : 1;
  const out = Number((num * scale).toPrecision(6));
  return out > 0 ? out : null;
}

export function formatResistanceLabel(ohms: number): string {
  if (ohms >= 1_000_000) return `${(ohms / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}MΩ`;
  if (ohms >= 1000) return `${(ohms / 1000).toFixed(2).replace(/\.?0+$/, '')}kΩ`;
  if (ohms < 10 && !Number.isInteger(ohms)) return `${ohms.toFixed(2).replace(/\.?0+$/, '')}Ω`;
  return `${Math.round(ohms * 100) / 100}Ω`;
}

export const resistorPart: PartDefinition<ResistorProps> = {
  id: 'resistor',
  name: 'Resistor',
  category: 'passive',
  description: 'Limits current flow and divides voltage following Ohm’s law (V = I·R). Supports 4-band and 5-band IEC 60062 codes.',
  pinoutNote:
    'Datasheet Ref: IEC 60062 / CFR-25 (4-band) & MFR-25 (5-band) axial resistor (non-polarized terminals A & B). Color bands update live from Resistance, Tolerance, and Band Count.',
  tags: ['passive', 'ohm', 'current limiter', 'resistor', 'e12', 'e24'],
  model3d: { kind: 'resistor' },
  width: 100,
  height: 40,
  defaultProps: {
    resistance: 330,
    powerRating: 0.25,
    tolerancePct: 5,
    bandCount: 4,
  },
  propertySchema: [
    {
      key: 'resistance',
      label: 'Resistance',
      type: 'number',
      unit: 'Ω',
      min: 0.1,
      max: 10_000_000,
      step: 10,
    },
    {
      key: 'bandCount',
      label: 'Color Code Bands',
      type: 'select',
      options: [
        { label: '4-Band (Standard ±5%/10%)', value: 4 },
        { label: '5-Band (Precision ±1%/0.5%)', value: 5 },
      ],
    },
    {
      key: 'tolerancePct',
      label: 'Tolerance Band',
      type: 'select',
      options: [
        { label: '±5% (Gold Band)', value: 5 },
        { label: '±1% (Brown Band)', value: 1 },
        { label: '±2% (Red Band)', value: 2 },
        { label: '±0.5% (Green Band)', value: 0.5 },
        { label: '±0.25% (Blue Band)', value: 0.25 },
        { label: '±0.1% (Violet Band)', value: 0.1 },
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
    partNumber: `${(props.bandCount ?? 4) === 5 ? 'MFR-25FB' : 'CFR-25JB'}-${formatResistanceLabel(Number(props.resistance ?? 330))}`,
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
      resistance: Math.max(0.1, Number(instance.props.resistance ?? 330)),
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
    const bandCount: 4 | 5 = Number(instance.props.bandCount ?? (tol <= 1 ? 5 : 4)) === 5 ? 5 : 4;
    const bands = getResistorColorBands(ohms, tol, bandCount);
    const rated = Number(instance.props.powerRating ?? 0.25);
    const hot = isRunning && runtime.powerWatts > rated;
    const bodyColor = hot ? '#ef4444' : bandCount === 5 ? '#5b8fb9' : '#d5be9c';

    return (
      <g>
        <defs>
          <pattern id={`resGrain-${instance.instanceId}`} width="4" height="4" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.55" fill="rgba(0,0,0,0.14)" />
            <circle cx="3" cy="2.8" r="0.45" fill="rgba(255,255,255,0.08)" />
          </pattern>
        </defs>
        {/* Solid Axial Tinned Copper Wire Leads */}
        <line x1="0" y1="20" x2="18" y2="20" stroke="#0b0e14" strokeWidth="5.2" strokeLinecap="round" />
        <line x1="0" y1="20" x2="18" y2="20" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="82" y1="20" x2="100" y2="20" stroke="#0b0e14" strokeWidth="5.2" strokeLinecap="round" />
        <line x1="82" y1="20" x2="100" y2="20" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />

        {/* End Lead Soldering Fillets / Metal Ferrules */}
        <rect x="16" y="13" width="5" height="14" rx="1.5" fill="#64748b" stroke="#0b0e14" strokeWidth="1.4" />
        <rect x="79" y="13" width="5" height="14" rx="1.5" fill="#64748b" stroke="#0b0e14" strokeWidth="1.4" />

        {/* Classic Flared Peanut Ceramic Body */}
        <path
          d="M 19 8 L 31 8 L 35 10.5 L 65 10.5 L 69 8 L 81 8 L 81 32 L 69 32 L 65 29.5 L 35 29.5 L 31 32 L 19 32 Z"
          fill={bodyColor}
          stroke="#0b0e14"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M 19 8 L 31 8 L 35 10.5 L 65 10.5 L 69 8 L 81 8 L 81 32 L 69 32 L 65 29.5 L 35 29.5 L 31 32 L 19 32 Z"
          fill={`url(#resGrain-${instance.instanceId})`}
        />
        {/* Crisp bottom shadow band & subtle upper ceramic highlight */}
        <rect x="35" y="11.5" width="30" height="2" fill="rgba(255,255,255,0.28)" />
        <rect x="35" y="27" width="30" height="2" fill="rgba(0,0,0,0.18)" />

        {/* Live Color Code Bands (4-band or 5-band) */}
        {bandCount === 5 ? (
          <>
            <rect x="25.5" y="9" width="4.8" height="22" fill={bands[0]} stroke="#0b0e14" strokeWidth="1" />
            <rect x="35" y="11" width="4.6" height="18" fill={bands[1]} stroke="#0b0e14" strokeWidth="1" />
            <rect x="42.5" y="11" width="4.6" height="18" fill={bands[2]} stroke="#0b0e14" strokeWidth="1" />
            <rect x="50" y="11" width="4.6" height="18" fill={bands[3]} stroke="#0b0e14" strokeWidth="1" />
            <rect x="68.5" y="9" width="5.2" height="22" fill={bands[4]} stroke="#0b0e14" strokeWidth="1" />
          </>
        ) : (
          <>
            <rect x="27" y="9" width="5.5" height="22" fill={bands[0]} stroke="#0b0e14" strokeWidth="1" />
            <rect x="38" y="11" width="5.2" height="18" fill={bands[1]} stroke="#0b0e14" strokeWidth="1" />
            <rect x="48" y="11" width="5.2" height="18" fill={bands[2]} stroke="#0b0e14" strokeWidth="1" />
            <rect x="67" y="9" width="5.5" height="22" fill={bands[3]} stroke="#0b0e14" strokeWidth="1" />
          </>
        )}

        {/* Value & Tolerance Silkscreen Stamp */}
        <text x="50" y="5" textAnchor="middle" fill="#e2e8f0" fontSize="6" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          {formatResistanceLabel(ohms)} ±{tol}%
        </text>
      </g>
    );
  },
};
