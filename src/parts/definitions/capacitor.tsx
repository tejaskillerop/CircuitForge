import { Diagnostic, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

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
  renderSvg: ({ instance }) => (
    <g>
      <defs>
        <linearGradient id={`capBody-${instance.instanceId}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="65%" stopColor="#334155" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
      </defs>
      <line x1="20" y1="48" x2="20" y2="70" stroke="#cbd5e1" strokeWidth="3.2" strokeLinecap="round" />
      <line x1="50" y1="48" x2="50" y2="70" stroke="#94a3b8" strokeWidth="3.2" strokeLinecap="round" />
      <rect x="13" y="10" width="44" height="40" rx="10" fill={`url(#capBody-${instance.instanceId})`} stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
      <ellipse cx="35" cy="11" rx="20" ry="4.5" fill="#cbd5e1" />
      <rect x="44" y="12" width="11" height="36" rx="3" fill="rgba(248, 250, 252, 0.78)" />
      <text x="29" y="34" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
        {instance.props.capacitanceUf}µF
      </text>
      <text x="49.5" y="34" textAnchor="middle" fill="#334155" fontSize="11" fontWeight="700">-</text>
    </g>
  ),
};
