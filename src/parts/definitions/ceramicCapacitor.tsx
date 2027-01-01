import { PartDefinition } from '../types';
import { formatCapacitorEiaCode } from './capacitor';

export interface CeramicCapacitorProps extends Record<string, unknown> {
  capacitanceNf: number;
  ratedVoltage: number;
}

export function formatCapacitanceNfLabel(nf: number): string {
  if (nf >= 1000) return `${(nf / 1000).toFixed(2).replace(/\.?0+$/, '')}µF`;
  if (nf >= 1) return `${Math.round(nf * 100) / 100}nF`;
  return `${Math.round(nf * 1000)}pF`;
}

export const ceramicCapacitorPart: PartDefinition<CeramicCapacitorProps> = {
  id: 'ceramic-capacitor',
  name: 'Ceramic Disc Capacitor',
  category: 'passive',
  description: 'Non-polarized multilayer/ceramic disc capacitor (e.g., 104 = 100nF) for decoupling and high-frequency filtering.',
  pinoutNote: 'Vishay K-Series non-polarized 2-pin radial ceramic disc: EIA 3-digit code printed on body (e.g. 104 = 100nF, 103 = 10nF, 472 = 4.7nF, 220 = 22pF).',
  tags: ['ceramic', 'capacitor', '104', 'decoupling', 'passive', 'disc'],
  model3d: { kind: 'ceramic-capacitor' },
  width: 86,
  height: 54,
  defaultProps: { capacitanceNf: 100, ratedVoltage: 50 },
  propertySchema: [
    { key: 'capacitanceNf', label: 'Capacitance', type: 'number', unit: 'nF', min: 0.001, max: 1000, step: 1 },
    { key: 'ratedVoltage', label: 'Voltage Rating', type: 'number', unit: 'V', min: 16, max: 1000, step: 25 },
  ],
  pins: [
    { id: 'a', name: 'Lead A', shortLabel: 'A', x: 0, y: 27, side: 'left', electricalType: 'passive' },
    { id: 'b', name: 'Lead B', shortLabel: 'B', x: 86, y: 27, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: (p) => {
    const nf = Number(p.capacitanceNf ?? 100);
    const code = formatCapacitorEiaCode(nf * 1000);
    return {
      partName: `Ceramic Capacitor ${formatCapacitanceNfLabel(nf)} (${code})`,
      partNumber: `CAP-CER-${code}`,
      valueLabel: `${code} (${formatCapacitanceNfLabel(nf)}) / ${p.ratedVoltage ?? 50}V`,
      category: 'Passives',
      approxCostUsd: 0.05,
    };
  },
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `ccap_${instance.instanceId}`, nodeA: pinNetMap.a, nodeB: pinNetMap.b, resistance: 5_000_000, pinAId: 'a', pinBId: 'b' },
  ],
  getLiveReading: (_r, props) => {
    const nf = Number(props.capacitanceNf ?? 100);
    const code = formatCapacitorEiaCode(nf * 1000);
    return { label: `${code} (${formatCapacitanceNfLabel(nf)}) • DC Block`, status: 'normal' };
  },
  renderSvg: ({ instance }) => {
    const nf = Number(instance.props.capacitanceNf ?? 100);
    const rv = Number(instance.props.ratedVoltage ?? 50);
    const eiaCode = formatCapacitorEiaCode(nf * 1000);

    return (
      <g>
        <defs>
          <pattern id={`ccGrain-${instance.instanceId}`} width="4" height="4" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.5" fill="rgba(0,0,0,0.12)" />
          </pattern>
        </defs>
        {/* Solid Radial Copper/Tinned Leads exiting Left & Right */}
        <line x1="0" y1="27" x2="22" y2="27" stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
        <line x1="0" y1="27" x2="22" y2="27" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="64" y1="27" x2="86" y2="27" stroke="#0b0e14" strokeWidth="5" strokeLinecap="round" />
        <line x1="64" y1="27" x2="86" y2="27" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
        {/* Epoxy Dipped Lead Fillets */}
        <path d="M 21 21 L 26 24 L 26 30 L 21 33 Z" fill="#b45309" stroke="#0b0e14" strokeWidth="1.4" />
        <path d="M 65 21 L 60 24 L 60 30 L 65 33 Z" fill="#b45309" stroke="#0b0e14" strokeWidth="1.4" />

        {/* Ceramic Ochre Disc Body with Flat Edge Rim */}
        <circle cx="43" cy="27" r="21" fill="#d97706" stroke="#0b0e14" strokeWidth="2.4" />
        <circle cx="43" cy="27" r="21" fill={`url(#ccGrain-${instance.instanceId})`} />
        <circle cx="43" cy="27" r="16.5" fill="#f59e0b" stroke="#92400e" strokeWidth="1" />
        <path d="M 31 16 A 14 14 0 0 1 54 15" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.8" strokeLinecap="round" />

        {/* EIA 3-Digit Marking & Value */}
        <text x="43" y="26" textAnchor="middle" fill="#1e293b" fontSize="9.5" fontWeight="900" fontFamily="JetBrains Mono, monospace">
          {eiaCode}
        </text>
        <line x1="33" y1="29" x2="53" y2="29" stroke="#1e293b" strokeWidth="1.2" />
        <text x="43" y="36.5" textAnchor="middle" fill="#0f172a" fontSize="5.4" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          {formatCapacitanceNfLabel(nf)} • {rv}V
        </text>
      </g>
    );
  },
};
