import { Diagnostic, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export function formatCapacitorEiaCode(picofarads: number): string {
  const safe = Math.max(0.5, Number.isFinite(picofarads) ? picofarads : 100_000);
  if (safe < 10) {
    return String(safe).replace('.', 'R');
  }
  let exp = Math.floor(Math.log10(safe)) - 1;
  let sig = Math.round(safe / Math.pow(10, exp));
  if (sig >= 100) {
    sig = Math.round(sig / 10);
    exp += 1;
  }
  const clampedExp = Math.max(0, Math.min(9, exp));
  return `${String(sig).padStart(2, '0')}${clampedExp}`;
}

export interface CapacitorProps extends Record<string, unknown> {
  capacitanceUf: number;
  ratedVoltage: number;
}

export const capacitorPart: PartDefinition<CapacitorProps> = {
  id: 'capacitor',
  name: 'Capacitor',
  category: 'passive',
  description: 'Stores electrical energy in an electric field and smooths supply ripple.',
  pinoutNote: 'Polarized radial aluminum electrolytic capacitor: gray/white side stripe marks Negative (-); longer lead marks Positive (+).',
  tags: ['capacitor', 'passive', 'filter', 'decoupling', 'uf'],
  model3d: { kind: 'capacitor' },
  width: 70,
  height: 70,
  defaultProps: {
    capacitanceUf: 100,
    ratedVoltage: 16,
  },
  propertySchema: [
    {
      key: 'capacitanceUf',
      label: 'Capacitance',
      type: 'number',
      unit: 'µF',
      min: 0.1,
      max: 10000,
      step: 10,
    },
    {
      key: 'ratedVoltage',
      label: 'Max Rated Voltage',
      type: 'number',
      unit: 'V',
      min: 5,
      max: 100,
      step: 1,
    },
  ],
  pins: [
    {
      id: 'pos',
      name: 'Positive (+)',
      shortLabel: '+',
      x: 20,
      y: 70,
      side: 'bottom',
      electricalType: 'passive',
    },
    {
      id: 'neg',
      name: 'Negative (-)',
      shortLabel: '-',
      x: 50,
      y: 70,
      side: 'bottom',
      electricalType: 'passive',
    },
  ],
  bomSpec: (props) => ({
    partName: `Electrolytic Capacitor ${props.capacitanceUf}µF`,
    partNumber: `ECA-${props.ratedVoltage}V-${props.capacitanceUf}U`,
    valueLabel: `${props.capacitanceUf}µF ${props.ratedVoltage}V`,
    category: 'Passive',
    approxCostUsd: 0.15,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    {
      kind: 'capacitor',
      id: `cap_${instance.instanceId}`,
      nodeA: pinNetMap.pos,
      nodeB: pinNetMap.neg,
      capacitance: Number(instance.props.capacitanceUf ?? 100) * 1e-6,
      pinAId: 'pos',
      pinBId: 'neg',
    },
  ],
  getLiveReading: (runtime, props) => {
    const dv = (runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0);
    const rated = Number(props.ratedVoltage ?? 16);
    return {
      label: `${props.capacitanceUf}µF • ${formatVoltage(dv)}`,
      status: Math.abs(dv) > rated || dv < -0.5 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const dv = (runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0);
      const rated = Number(instance.props.ratedVoltage ?? 16);
      if (dv < -0.5) {
        diagnostics.push({
          id: `cap_rev_${instance.instanceId}`,
          severity: 'error',
          title: 'Polarized Capacitor Reversed!',
          message: `Electrolytic capacitor is reverse-biased by ${formatVoltage(Math.abs(dv))}.`,
          fixHint: 'Swap the + and - leads so the positive side connects to the higher voltage.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'pos' }],
          wireIds: [],
        });
      } else if (dv > rated) {
        diagnostics.push({
          id: `cap_ov_${instance.instanceId}`,
          severity: 'error',
          title: 'Capacitor Over-Voltage!',
          message: `Voltage across capacitor (${formatVoltage(dv)}) exceeds its ${rated}V rating.`,
          fixHint: 'Use a capacitor with a higher voltage rating (at least 1.5× your supply).',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'pos' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance }) => {
    const uf = Number(instance.props.capacitanceUf ?? 100);
    const rv = Number(instance.props.ratedVoltage ?? 16);
    const label = uf >= 1000 ? `${(uf / 1000).toFixed(1).replace(/\.0$/, '')}mF` : `${uf}µF`;
    return (
      <g>
        <defs>
          <pattern id={`capGrain-${instance.instanceId}`} width="4" height="4" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.5" fill="rgba(255,255,255,0.06)" />
            <circle cx="3" cy="3" r="0.5" fill="rgba(0,0,0,0.22)" />
          </pattern>
        </defs>
        {/* Longer Positive (+) Anode Lead vs Shorter Negative (-) Lead */}
        <line x1="20" y1="44" x2="20" y2="70" stroke="#0b0e14" strokeWidth="5.2" strokeLinecap="round" />
        <line x1="20" y1="44" x2="20" y2="70" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="50" y1="48" x2="50" y2="70" stroke="#0b0e14" strokeWidth="5.2" strokeLinecap="round" />
        <line x1="50" y1="48" x2="50" y2="70" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
        {/* Bottom rubber bung */}
        <rect x="15" y="45" width="40" height="6" rx="2" fill="#0f172a" stroke="#0b0e14" strokeWidth="1.5" />

        {/* Matte Indigo/Slate Electrolytic Cylinder Sleeve */}
        <rect x="12" y="8" width="46" height="41" rx="7" fill="#1e293b" stroke="#0b0e14" strokeWidth="2.4" />
        <rect x="12" y="8" width="46" height="41" rx="7" fill={`url(#capGrain-${instance.instanceId})`} />

        {/* Brushed Aluminum Top Cap + Relief Score Cross */}
        <ellipse cx="35" cy="11" rx="21" ry="4.5" fill="#cbd5e1" stroke="#0b0e14" strokeWidth="1.8" />
        <line x1="26" y1="11" x2="44" y2="11" stroke="#475569" strokeWidth="1.2" />
        <line x1="35" y1="8" x2="35" y2="14" stroke="#475569" strokeWidth="1.2" />

        {/* Prominent Vertical Negative Polarity Stripe with '-' Arrows */}
        <rect x="44" y="14" width="12" height="33" rx="2" fill="#e2e8f0" stroke="#0b0e14" strokeWidth="1.3" />
        <text x="50" y="25" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="900">−</text>
        <text x="50" y="34" textAnchor="middle" fill="#0f172a" fontSize="7" fontWeight="900">▼</text>
        <text x="50" y="43" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="900">−</text>

        {/* Long Lead '+' Stamp & Capacitance/Voltage Print */}
        <text x="15" y="61" fill="#fb923c" fontSize="8" fontWeight="900" fontFamily="JetBrains Mono, monospace">+</text>
        <text x="28" y="28" textAnchor="middle" fill="#f8fafc" fontSize="7.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          {label}
        </text>
        <text x="28" y="39" textAnchor="middle" fill="#eab308" fontSize="6.8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          {rv}V
        </text>
      </g>
    );
  },
};
